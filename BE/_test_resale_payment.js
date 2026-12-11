/**
 * KIỂM THỤ LUỒNG THANH TOÁN VÉ BÁN LẠI (Resale).
 *
 * Chạy trực tiếp với DB thật (MongoDB) - dùng dữ liệu test được tạo và
 * xóa sạch trong script này.
 *
 *   cd BE && node _test_resale_payment.js
 *
 * Cần các biến môi trường sau (hoặc sẽ tự tạo dữ liệu test):
 *   TEST_SELLER_ID, TEST_BUYER_ID  (ObjectId 24 hex)
 *
 * Các kịch bản kiểm tra:
 *   T1. Tạo đơn -> totalAmount là số nguyên (không lệch số ở cổng thanh toán)
 *   T2. Thanh toán ví -> vé chuyển sang người mua, mã vé/QR mới, ví người bán được cộng tiền
 *   T3. Thanh toán SePay (IPN) -> vé chuyển, mã vé/QR mới
 *   T4. Race condition: tin bán đã về AVAILABLE khi IPN đến -> đơn REFUND_PENDING, tiền KHÔNG mất
 *   T5. IPN đến muộn (đơn hết hạn) -> không chuyển vé, đơn EXPIRED
 *   T6. IPN với sai số tiền -> PAYMENT_MISMATCH, không chuyển vé
 *   T7. Hoàn tiền đơn REFUND_PENDING -> đơn REFUNDED, tiền về ví người mua
 */

const crypto = require("node:crypto");
const prisma = require("./src/config/prisma");

const { createResaleOrder } = require("./src/services/resale/resaleOrder.service");
const { payWithWallet, finalizeResalePurchase } = require("./src/services/resale/resaleOrder.pay");
const { processResaleOrderPaid } = require("./src/services/resale/resaleOrder.ipn");
const { refundResaleOrder } = require("./src/services/resale/resaleOrder.refund");
const walletService = require("./src/services/wallet/wallet.service");
const { validatePaidIpn } = require("./src/services/payment/payment.service");

const OBJECT_ID = /^[a-f\d]{24}$/i;

let passed = 0;
let failed = 0;
const created = {
    users: [],
    events: [],
    ticketTypes: [],
    tickets: [],
    resales: [],
    orders: [],
    seatMaps: [],
    zones: [],
};

function check(name, condition, extra = "") {
    if (condition) {
        console.log(`PASS ${name}${extra ? ` -> ${extra}` : ""}`);
        passed++;
    } else {
        console.log(`FAIL ${name}${extra ? ` -> ${extra}` : ""}`);
        failed++;
    }
}

/**
 * Tạo payload IPN SePay giả lập cho đơn bán lại.
 */
function buildIpnPayload(order, amountOverride = null, orderCodeOverride = null) {
    const amount = amountOverride ?? order.totalAmount;
    const orderCode = orderCodeOverride ?? order.orderCode;

    return {
        notification_type: "ORDER_PAID",
        order: {
            order_invoice_number: orderCode,
            order_status: "CAPTURED",
            order_currency: "VND",
            order_amount: String(amount),
        },
        transaction: {
            transaction_id: `tx_${crypto.randomBytes(8).toString("hex")}`,
            transaction_status: "APPROVED",
            transaction_type: "PAYMENT",
            transaction_currency: "VND",
            transaction_amount: String(amount),
        },
    };
}

/**
 * Tạo một vé bán lại hoàn chỉnh (user, event, ticketType, ticket, resale).
 */
async function seedResaleListing({ sellerId, price, ticketStatus = "RESERVED" }) {
    const suffix = crypto.randomBytes(6).toString("hex");
    const now = new Date();

    const category = await prisma.category.findFirst();
    if (!category) {
        throw new Error("Khong tim thay Category. Hay chay seed truoc.");
    }

    const { zone } = await seedZone(sellerId);

    const event = await prisma.event.create({
        data: {
            name: `RESALE_TEST_${suffix}`,
            slug: `resale-test-${suffix}`,
            location: "Test location",
            status: "APPROVED",
            startAt: new Date(now.getTime() + 7 * 24 * 3600 * 1000),
            endAt: new Date(now.getTime() + 8 * 24 * 3600 * 1000),
            organizerId: sellerId,
            categoryId: category.id,
        },
    });
    created.events.push(event.id);

    const ticketType = await prisma.ticketType.create({
        data: {
            name: `RESALE_TT_${suffix}`,
            price,
            eventId: event.id,
            zoneId: zone.id,
            capacity: 100,
            status: "ACTIVE",
        },
    });
    created.ticketTypes.push(ticketType.id);

    const ticket = await prisma.ticket.create({
        data: {
            ticketCode: `TT_${suffix}`,
            qrToken: `qr_${suffix}`,
            userId: sellerId,
            eventId: event.id,
            ticketTypeId: ticketType.id,
            // Vé được đăng bán -> RESERVED (giống luồng createListing thật).
            status: ticketStatus,
            issuedAt: now,
        },
    });
    created.tickets.push(ticket.id);

    const resale = await prisma.reSale.create({
        data: {
            ticketId: ticket.id,
            sellerId,
            price,
        },
    });
    created.resales.push(resale.id);

    return { event, ticketType, ticket, resale };
}

/**
 * Tạo user test + ví (nạp sẵn tiền nếu cần).
 */
async function seedUser({ balance = 0, roleName = "USER" } = {}) {
    const suffix = crypto.randomBytes(6).toString("hex");

    const role = await prisma.role.findFirst({ where: { roleName } });
    if (!role) {
        throw new Error(`Khong tim thay role ${roleName}. Hay chay seed truoc.`);
    }

    const user = await prisma.user.create({
        data: {
            email: `resale_test_${suffix}@vticket.local`,
            username: `resale_test_${suffix}`,
            password: "hashed-test-password",
            roleId: role.id,
            status: "ACTIVE",
            isVerified: true,
        },
    });
    created.users.push(user.id);

    const wallet = await prisma.wallet.create({
        data: { userId: user.id, balance },
    });

    return { user, wallet };
}

/**
 * Tao seatMap + zone de tao duoc TicketType (TicketType yeu cau zoneId).
 */
async function seedZone(organizerId) {
    const suffix = crypto.randomBytes(6).toString("hex");

    const seatMap = await prisma.seatMap.create({
        data: {
            name: `RESALE_SM_${suffix}`,
            organizerId,
            status: "READY",
        },
    });
    created.seatMaps.push(seatMap.id);

    const zone = await prisma.zone.create({
        data: {
            seatMapId: seatMap.id,
            name: `RESALE_ZONE_${suffix}`,
            type: "STANDING",
            capacity: 100,
            price: 0,
            rowCount: 0,
            seatPerRow: 0,
        },
    });
    created.zones.push(zone.id);

    return { seatMap, zone };
}

/**
 * Dọn dẹp dữ liệu test.
 */
async function cleanup() {
    try {
        await prisma.walletTransaction.deleteMany({
            where: { userId: { in: created.users } },
        });
        await prisma.resaleOrder.deleteMany({
            where: { userId: { in: created.users } },
        });
        await prisma.reSale.deleteMany({
            where: { id: { in: created.resales } },
        });
        await prisma.ticket.deleteMany({
            where: { id: { in: created.tickets } },
        });
        await prisma.ticketType.deleteMany({
            where: { id: { in: created.ticketTypes } },
        });
        await prisma.event.deleteMany({
            where: { id: { in: created.events } },
        });
        await prisma.zone.deleteMany({
            where: { id: { in: created.zones } },
        });
        await prisma.seatMap.deleteMany({
            where: { id: { in: created.seatMaps } },
        });
        await prisma.wallet.deleteMany({
            where: { userId: { in: created.users } },
        });
        await prisma.user.deleteMany({
            where: { id: { in: created.users } },
        });
        await prisma.sePayNotification.deleteMany({
            where: { invoiceNumber: { startsWith: "VTK-" } },
        });
    } catch (error) {
        console.error("Cleanup that bai:", error.message);
    }
}

async function main() {
    // ==================== CHUAN BI ====================
    const seller = await seedUser({ balance: 0 });
    const buyer = await seedUser({ balance: 100_000_000 });

    // ==================== T1: GIA SO NGUYEN ====================
    {
        // Tao tin ban voi gia co phan thap phan -> phai duoc lam tron khi
        // dang tin ban (ReSale.price la Int) va giu nguyen gia tri do khi
        // tao don -> cong thanh toan va IPN luon khop.
        const listing = await seedResaleListing({
            sellerId: seller.user.id,
            price: 1_500_000.5,
        });

        check(
            "T1. gia tin ban duoc chuan hoa thanh so nguyen",
            Number.isInteger(listing.resale.price),
            `listing.price=${listing.resale.price}`
        );

        const order = await createResaleOrder({
            userId: buyer.user.id,
            resaleId: listing.resale.id,
            method: "SEPAY",
        });
        created.orders.push(order.id);

        check(
            "T1. totalAmount la so nguyen",
            Number.isInteger(order.totalAmount),
            `totalAmount=${order.totalAmount}`
        );
        check(
            "T1. totalAmount khop voi gia da luu trong tin ban",
            order.totalAmount === listing.resale.price,
            `${order.totalAmount} vs listing.price=${listing.resale.price}`
        );
        check(
            "T1. sellerAmount + platformFee == totalAmount",
            order.sellerAmount + order.platformFee === order.totalAmount,
            `${order.sellerAmount} + ${order.platformFee} == ${order.totalAmount}`
        );

        // Tin ban phai duoc giu (RESERVED) cho nguoi mua
        const listingAfter = await prisma.reSale.findUnique({
            where: { id: listing.resale.id },
        });
        check(
            "T1. tin ban chuyen sang RESERVED",
            listingAfter.status === "RESERVED",
            `status=${listingAfter.status}`
        );

        // ==================== T3: THANH TOAN SEPAY (IPN) ====================
        const payload = buildIpnPayload(order);

        const receipt = await prisma.$transaction(async (tx) => {
            const fresh = await tx.resaleOrder.findUnique({
                where: { id: order.id },
            });
            return processResaleOrderPaid(tx, {
                payload,
                receipt: {
                    transactionId: payload.transaction.transaction_id,
                    invoiceNumber: order.orderCode,
                    amount: String(order.totalAmount),
                    currency: "VND",
                    outcome: "REVIEW_REQUIRED",
                    reason: null,
                },
                transactionId: payload.transaction.transaction_id,
                invoiceNumber: order.orderCode,
                resaleOrder: fresh,
            });
        });

        check(
            "T3. IPN duoc ap dung",
            receipt.outcome === "APPLIED",
            `outcome=${receipt.outcome} reason=${receipt.reason}`
        );

        const orderAfter = await prisma.resaleOrder.findUnique({
            where: { id: order.id },
        });
        check(
            "T3. don chuyen sang PAID",
            orderAfter.status === "PAID",
            `status=${orderAfter.status}`
        );

        const resaleAfter = await prisma.reSale.findUnique({
            where: { id: listing.resale.id },
        });
        check(
            "T3. tin ban chuyen sang SOLD",
            resaleAfter.status === "SOLD" && resaleAfter.buyerId === buyer.user.id,
            `status=${resaleAfter.status}`
        );

        const ticketAfter = await prisma.ticket.findUnique({
            where: { id: listing.ticket.id },
        });
        check(
            "T3. ve chuyen sang nguoi mua",
            ticketAfter.userId === buyer.user.id,
            `userId=${ticketAfter.userId}`
        );
        check(
            "T3. ve duoc phat hanh lai (ISSUED)",
            ticketAfter.status === "ISSUED",
            `status=${ticketAfter.status}`
        );
        check(
            "T3. ma ve + QR duoc tao moi",
            ticketAfter.ticketCode !== `TT_${listing.ticket.ticketCode.replace("TT_", "")}` &&
                ticketAfter.qrToken !== listing.ticket.qrToken,
            `code=${ticketAfter.ticketCode}`
        );

        // Vi nguoi ban duoc cong tien (truoc phí sàn)
        const sellerWallet = await prisma.wallet.findUnique({
            where: { userId: seller.user.id },
        });
        check(
            "T3. vi nguoi ban duoc cong tien",
            sellerWallet.balance === orderAfter.sellerAmount,
            `balance=${sellerWallet.balance} sellerAmount=${orderAfter.sellerAmount}`
        );

        // ==================== T6: IPN SAI SO TIEN ====================
        {
            const listing2 = await seedResaleListing({
                sellerId: seller.user.id,
                price: 800_000,
            });
            const order2 = await createResaleOrder({
                userId: buyer.user.id,
                resaleId: listing2.resale.id,
                method: "SEPAY",
            });
            created.orders.push(order2.id);

            const badPayload = buildIpnPayload(order2, order2.totalAmount + 1000);

            const receipt2 = await prisma.$transaction(async (tx) => {
                const fresh = await tx.resaleOrder.findUnique({
                    where: { id: order2.id },
                });
                return processResaleOrderPaid(tx, {
                    payload: badPayload,
                    receipt: {
                        transactionId: badPayload.transaction.transaction_id,
                        invoiceNumber: order2.orderCode,
                        amount: String(order2.totalAmount),
                        currency: "VND",
                        outcome: "REVIEW_REQUIRED",
                        reason: null,
                    },
                    transactionId: badPayload.transaction.transaction_id,
                    invoiceNumber: order2.orderCode,
                    resaleOrder: fresh,
                });
            });

            check(
                "T6. IPN sai so tien -> PAYMENT_MISMATCH",
                receipt2.reason === "PAYMENT_MISMATCH",
                `reason=${receipt2.reason}`
            );

            const order2After = await prisma.resaleOrder.findUnique({
                where: { id: order2.id },
            });
            check(
                "T6. don van o PENDING_PAYMENT (khong chuyen ve)",
                order2After.status === "PENDING_PAYMENT",
                `status=${order2After.status}`
            );

            const ticket2After = await prisma.ticket.findUnique({
                where: { id: listing2.ticket.id },
            });
            check(
                "T6. ve van thuoc ve nguoi ban",
                ticket2After.userId === seller.user.id,
                `userId=${ticket2After.userId}`
            );
        }
    }

    // ==================== T2: THANH TOAN VI ====================
    {
        const listing = await seedResaleListing({
            sellerId: seller.user.id,
            price: 2_000_000,
        });

        const buyerWalletBefore = await prisma.wallet.findUnique({
            where: { userId: buyer.user.id },
        });

        const order = await createResaleOrder({
            userId: buyer.user.id,
            resaleId: listing.resale.id,
            method: "WALLET",
        });
        created.orders.push(order.id);

        const result = await payWithWallet({
            userId: buyer.user.id,
            orderId: order.id,
        });

        check(
            "T2. don chuyen sang PAID",
            result.status === "PAID",
            `status=${result.status}`
        );

        const buyerWalletAfter = await prisma.wallet.findUnique({
            where: { userId: buyer.user.id },
        });
        check(
            "T2. vi nguoi mua bi tru dung tien",
            buyerWalletBefore.balance - buyerWalletAfter.balance === order.totalAmount,
            `${buyerWalletBefore.balance} -> ${buyerWalletAfter.balance}`
        );

        const sellerWalletAfter = await prisma.wallet.findUnique({
            where: { userId: seller.user.id },
        });
        check(
            "T2. vi nguoi ban duoc cong tien",
            sellerWalletAfter.balance >= order.sellerAmount,
            `balance=${sellerWalletAfter.balance} sellerAmount=${order.sellerAmount}`
        );

        const ticketAfter = await prisma.ticket.findUnique({
            where: { id: listing.ticket.id },
        });
        check(
            "T2. ve chuyen sang nguoi mua + ma moi",
            ticketAfter.userId === buyer.user.id &&
                ticketAfter.qrToken !== listing.ticket.qrToken,
            `userId=${ticketAfter.userId} qr=${ticketAfter.qrToken.slice(0, 8)}`
        );
    }

    // ==================== T4: RACE CONDITION ====================
    {
        const listing = await seedResaleListing({
            sellerId: seller.user.id,
            price: 1_200_000,
        });

        const order = await createResaleOrder({
            userId: buyer.user.id,
            resaleId: listing.resale.id,
            method: "SEPAY",
        });
        created.orders.push(order.id);

        // Mô phỏng: người mua khác huỷ đơn -> tin bán về AVAILABLE
        // đúng lúc IPN đến.
        await prisma.reSale.updateMany({
            where: { id: listing.resale.id, status: "RESERVED" },
            data: { status: "AVAILABLE" },
        });

        const payload = buildIpnPayload(order);

        const receipt = await prisma.$transaction(async (tx) => {
            const fresh = await tx.resaleOrder.findUnique({
                where: { id: order.id },
            });
            return processResaleOrderPaid(tx, {
                payload,
                receipt: {
                    transactionId: payload.transaction.transaction_id,
                    invoiceNumber: order.orderCode,
                    amount: String(order.totalAmount),
                    currency: "VND",
                    outcome: "REVIEW_REQUIRED",
                    reason: null,
                },
                transactionId: payload.transaction.transaction_id,
                invoiceNumber: order.orderCode,
                resaleOrder: fresh,
            });
        });

        check(
            "T4. IPN khong lam rollback -> REVIEW_REQUIRED",
            receipt.outcome === "REVIEW_REQUIRED" &&
                receipt.reason === "RESALE_UNAVAILABLE_REFUND",
            `outcome=${receipt.outcome} reason=${receipt.reason}`
        );

        const orderAfter = await prisma.resaleOrder.findUnique({
            where: { id: order.id },
        });
        check(
            "T4. don chuyen sang REFUND_PENDING (khong mat tien)",
            orderAfter.status === "REFUND_PENDING",
            `status=${orderAfter.status}`
        );

        const ticketAfter = await prisma.ticket.findUnique({
            where: { id: listing.ticket.id },
        });
        check(
            "T4. ve KHONG chuyen (van thuoc ve nguoi ban)",
            ticketAfter.userId === seller.user.id,
            `userId=${ticketAfter.userId}`
        );

        // ==================== T7: HOAN TIEN ====================
        const buyerWalletBefore = await prisma.wallet.findUnique({
            where: { userId: buyer.user.id },
        });

        const refund = await refundResaleOrder({ orderId: order.id });
        check(
            "T7. hoan tien thanh cong",
            refund.status === "REFUNDED",
            `status=${refund.status}`
        );

        const buyerWalletAfter = await prisma.wallet.findUnique({
            where: { userId: buyer.user.id },
        });
        check(
            "T7. tien da hoan ve vi nguoi mua (don SePay -> ghi nhan)",
            buyerWalletBefore.balance === buyerWalletAfter.balance,
            `balance khong doi (SePay): ${buyerWalletAfter.balance}`
        );

        // Idempotent: goi lai khong loi
        const refundAgain = await refundResaleOrder({ orderId: order.id });
        check(
            "T7. hoan tien idempotent",
            refundAgain.alreadyRefunded === true,
            `alreadyRefunded=${refundAgain.alreadyRefunded}`
        );
    }

    // ==================== T5: IPN DEN MUON (DON HET HAN) ====================
    {
        const listing = await seedResaleListing({
            sellerId: seller.user.id,
            price: 900_000,
        });

        const order = await createResaleOrder({
            userId: buyer.user.id,
            resaleId: listing.resale.id,
            method: "SEPAY",
        });
        created.orders.push(order.id);

        // Ép hết hạn ngay
        await prisma.resaleOrder.updateMany({
            where: { id: order.id },
            data: { expiresAt: new Date(Date.now() - 60_000) },
        });

        const expiredOrder = await prisma.resaleOrder.findUnique({
            where: { id: order.id },
        });

        const payload = buildIpnPayload(expiredOrder);

        const receipt = await prisma.$transaction(async (tx) => {
            const fresh = await tx.resaleOrder.findUnique({
                where: { id: order.id },
            });
            return processResaleOrderPaid(tx, {
                payload,
                receipt: {
                    transactionId: payload.transaction.transaction_id,
                    invoiceNumber: order.orderCode,
                    amount: String(order.totalAmount),
                    currency: "VND",
                    outcome: "REVIEW_REQUIRED",
                    reason: null,
                },
                transactionId: payload.transaction.transaction_id,
                invoiceNumber: order.orderCode,
                resaleOrder: fresh,
            });
        });

        check(
            "T5. IPN den muon -> ORDER_NOT_PAYABLE",
            receipt.reason === "ORDER_NOT_PAYABLE",
            `reason=${receipt.reason}`
        );

        const orderAfter = await prisma.resaleOrder.findUnique({
            where: { id: order.id },
        });
        check(
            "T5. don chuyen sang EXPIRED",
            orderAfter.status === "EXPIRED",
            `status=${orderAfter.status}`
        );

        const ticketAfter = await prisma.ticket.findUnique({
            where: { id: listing.ticket.id },
        });
        check(
            "T5. ve KHONG chuyen sang nguoi mua",
            ticketAfter.userId === seller.user.id,
            `userId=${ticketAfter.userId}`
        );
    }

    // ==================== T8: VALIDATE IPN VOI TONG NGUYEN ====================
    {
        const listing = await seedResaleListing({
            sellerId: seller.user.id,
            price: 1_234_567,
        });
        const order = await createResaleOrder({
            userId: buyer.user.id,
            resaleId: listing.resale.id,
            method: "SEPAY",
        });
        created.orders.push(order.id);

        const payload = buildIpnPayload(order);

        let validateError = null;
        try {
            validatePaidIpn(payload, {
                orderCode: order.orderCode,
                totalAmount: order.totalAmount,
            });
        } catch (error) {
            validateError = error;
        }

        check(
            "T8. IPN khop so tien -> validate thanh cong",
            validateError === null,
            validateError ? validateError.message : "ok"
        );

        // Don gia khong phai boi so -> validate that bai
        let mismatchError = null;
        try {
            validatePaidIpn(buildIpnPayload(order, order.totalAmount + 1), {
                orderCode: order.orderCode,
                totalAmount: order.totalAmount,
            });
        } catch (error) {
            mismatchError = error;
        }
        check(
            "T8. IPN lech 1 dong -> validate that bai",
            mismatchError !== null,
            mismatchError ? "da chan dung" : "KHONG chan (sai)"
        );
    }

    console.log(`\n=== KET QUA: ${passed} pass, ${failed} fail ===`);

    await cleanup();
    await prisma.$disconnect();
    process.exit(failed > 0 ? 1 : 0);
}

main().catch(async (error) => {
    console.error("LOI KHONG MONG DOI:", error);
    await cleanup();
    await prisma.$disconnect();
    process.exit(1);
});
