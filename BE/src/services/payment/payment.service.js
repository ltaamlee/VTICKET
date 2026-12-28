const crypto = require("node:crypto");
const { SePayPgClient } = require("sepay-pg-node");
const { formatVND } = require("../../utils/money");
const { AppException, BadRequestException, ConflictException, UnauthorizedException } = require("../../exceptions");

function getConfig() {
    const { SEPAY_ENV, SEPAY_MERCHANT_ID, SEPAY_SECRET_KEY, SEPAY_IPN_SECRET, FRONTEND_URL } = process.env;
    if (!["sandbox", "production"].includes(SEPAY_ENV) ||
        !SEPAY_MERCHANT_ID || !SEPAY_SECRET_KEY || !SEPAY_IPN_SECRET || !FRONTEND_URL) {
        throw new AppException("Thiếu hoặc sai cấu hình SePay trong biến môi trường", 503);
    }

    let frontendUrl;
    try {
        frontendUrl = new URL(FRONTEND_URL);
    } catch {
        throw new AppException("FRONTEND_URL không hợp lệ", 503);
    }
    if (!["http:", "https:"].includes(frontendUrl.protocol) ||
        frontendUrl.username || frontendUrl.password ||
        frontendUrl.search || frontendUrl.hash) {
        throw new AppException("FRONTEND_URL không hợp lệ", 503);
    }
    if (SEPAY_ENV === "production" && frontendUrl.protocol !== "https:") {
        throw new AppException("FRONTEND_URL phải dùng HTTPS trong môi trường production", 503);
    }
    return {
        env: SEPAY_ENV,
        merchantId: SEPAY_MERCHANT_ID,
        secretKey: SEPAY_SECRET_KEY,
        ipnSecret: SEPAY_IPN_SECRET,
        frontendUrl: frontendUrl.toString().replace(/\/+$/, ""),
    };
}

function appendQuery(baseUrl, params) {
    const url = new URL(baseUrl);
    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
    }
    return url.toString();
}

function checkoutFields(order, options = {}) {
    const config = getConfig();
    if (!order || typeof order.id !== "string" ||
        typeof order.orderCode !== "string" || !order.orderCode ||
        typeof order.userId !== "string" ||
        !Number.isSafeInteger(order.totalAmount) || order.totalAmount <= 0) {
        throw new BadRequestException("Thông tin đơn hàng không hợp lệ để thanh toán");
    }

    const client = new SePayPgClient({
        env: config.env,
        merchant_id: config.merchantId,
        secret_key: config.secretKey,
    });

    // returnPath cho phép mỗi loại đơn có URL quay về riêng
    // (đơn vé thường -> /orders/:id, đơn bán lại -> /resales/orders/:id)
    const returnPath = typeof options.returnPath === "string" && options.returnPath
        ? options.returnPath
        : `/orders/${encodeURIComponent(order.id)}`;
    const returnUrl = `${config.frontendUrl}${returnPath}`;
    const description = typeof options.description === "string" && options.description
        ? options.description
        : `Thanh toan don hang ${order.orderCode}`;

    return {
        url: client.checkout.initCheckoutUrl(),
        fields: client.checkout.initOneTimePaymentFields({
            operation: "PURCHASE",
            payment_method: "BANK_TRANSFER",
            order_invoice_number: order.orderCode,
            order_amount: order.totalAmount,
            currency: "VND",
            order_description: description,
            customer_id: order.userId,
            success_url: appendQuery(returnUrl, { payment: "success" }),
            error_url: appendQuery(returnUrl, { payment: "error" }),
            cancel_url: appendQuery(returnUrl, { payment: "cancel" }),
        }),
    };
}

/**
 * Đánh dấu đơn đã thanh toán + phát hành vé + ghi Payment + xếp hàng email.
 * Dùng chung cho mọi cổng (SePay, ví) bên trong một transaction.
 * Trả về order đã cập nhật.
 */
async function fulfillPaidOrder(tx, { order, method, transactionCode, now = new Date() }) {
    const isFree = Math.round(Number(order.totalAmount) || 0) === 0;
    const updated = await tx.order.updateMany({
        where: { id: order.id, status: "PENDING_PAYMENT", expiresAt: { gt: now } },
        data: { status: "PAID" },
    });
    if (!updated.count) throw new AppException("Không thể xác nhận trạng thái đơn hàng", 503);
    for (const item of order.orderItems) {
        const issued = await tx.ticket.updateMany({
            where: { orderItemId: item.id, status: "RESERVED" },
            data: { status: "ISSUED", issuedAt: now },
        });
        if (issued.count !== item.quantity) throw new AppException("Không thể phát hành đầy đủ vé", 503);
    }

    // Đơn vé free
    if (isFree) {
        await tx.ticketEmailDelivery.create({ data: { orderId: order.id } });
        return order;
    }
    await tx.payment.create({
            data: { orderId: order.id, transactionCode, amount: order.totalAmount, method, status: "SUCCESS", paidAt: now },
        });
    await tx.ticketEmailDelivery.create({ data: { orderId: order.id } });

    // Ghi doanh thu + phí sàn cho BTC/hệ thống
    const eventId = order.orderItems?.[0]?.ticketType?.eventId || null;
    const { creditEventRevenueInTransaction } = require("../user/order.service");
    if (eventId) await creditEventRevenueInTransaction(tx, { order, eventId });
    return tx.order.findUnique({ where: { id: order.id } });
}

function authenticateIpn(secret) {
    if (!process.env.SEPAY_IPN_SECRET) {
        throw new AppException("Thiếu cấu hình xác thực IPN SePay", 503);
    }
    const expected = Buffer.from(process.env.SEPAY_IPN_SECRET);
    const received = Buffer.from(typeof secret === "string" ? secret : "");
    if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
        throw new UnauthorizedException("Xác thực IPN SePay thất bại");
    }
}

function parseVnd(value) {
    const text = String(value);
    if (!/^(?:0|[1-9]\d*)(?:\.0{1,2})?$/.test(text)) return null;
    const amount = Number(text);
    return Number.isSafeInteger(amount) ? amount : null;
}

function validatePaidIpn(payload, order) {    const notification = payload?.order;
    const transaction = payload?.transaction;
    if (!order || typeof order.orderCode !== "string" ||
        !Number.isSafeInteger(order.totalAmount) || order.totalAmount <= 0 ||
        payload?.notification_type !== "ORDER_PAID" ||
        notification?.order_invoice_number !== order.orderCode ||
        notification?.order_status !== "CAPTURED" ||
        notification?.order_currency !== "VND" ||
        transaction?.transaction_status !== "APPROVED" ||
        transaction?.transaction_type !== "PAYMENT" ||
        transaction?.transaction_currency !== "VND" ||
        typeof transaction?.transaction_id !== "string" ||
        !transaction.transaction_id.trim() ||
        parseVnd(notification?.order_amount) !== order.totalAmount ||
        parseVnd(transaction?.transaction_amount) !== order.totalAmount) {
        throw new BadRequestException("Thông báo thanh toán SePay không khớp đơn hàng");
    }
    return { transactionId: transaction.transaction_id };
}

/**
 * Gửi thông báo realtime "thanh toán thành công" cho khách hàng.
 */
async function notifyPaymentSuccess({ userId, orderCode, orderId, eventId, amount }) {
    try {
        const notificationService = require("../notification/notification.service");
        const prisma = require("../../config/prisma");

        let eventTitle = null;
        if (eventId) {
            const event = await prisma.event.findUnique({
                where: { id: eventId },
                select: { name: true },
            });
            eventTitle = event?.name || null;
        }

        const formattedAmount = Number.isFinite(Number(amount))
            ? formatVND(amount, false)
            : null;

        await notificationService.notify({
            type: "PAYMENT_SUCCESS",
            userId,
            title: "Thanh toán thành công",
            body: eventTitle
                ? `Thanh toán đơn hàng ${orderCode} cho sự kiện "${eventTitle}" đã thành công${formattedAmount ? ` với số tiền ${formattedAmount} đ` : ""}.`
                : `Thanh toán đơn hàng ${orderCode} đã thành công${formattedAmount ? ` với số tiền ${formattedAmount} đ` : ""}.`,

            link: orderId ? `/orders/${orderId}` : "/my-tickets",
            metadata: { orderCode, orderId, eventId, eventTitle, amount },
        });
    } catch (error) {
        console.error("[Notification] Gửi thông báo thanh toán lỗi:", error.code || error.name || error.message);
    }
}

/**
 * Gửi thông báo realtime cho người mua và người bán sau khi giao dịch bán
 */
async function notifyResalePurchaseSuccess(resaleOrderId) {
    try {
        const prisma = require("../../config/prisma");
        const { notifyResaleParticipants } = require("../resale/resaleOrder.pay");

        const order = await prisma.resaleOrder.findUnique({
            where: { id: resaleOrderId },
            include: { resale: { include: { ticket: { select: { id: true } } } } },
        });

        if (!order) return;

        await notifyResaleParticipants({
            sellerId: order.resale.sellerId,
            buyerId: order.userId,
            ticketId: order.resale.ticketId,
            orderCode: order.orderCode,
            sellerAmount: order.sellerAmount,
            totalAmount: order.totalAmount,
        });
    } catch (error) {
        console.error("[Notification] Gửi thông báo bán lại lỗi:", error.code || error.name || error.message);
    }
}

const inFlightOrders = new Map();

async function processOrderPaid(payload) {
    if (payload?.notification_type !== "ORDER_PAID") {
        throw new AppException("Loại thông báo SePay chưa được hỗ trợ; cần đối soát thủ công", 503);
    }
    const invoiceNumber = payload?.order?.order_invoice_number;
    const transactionId = payload?.transaction?.transaction_id;
    if (typeof invoiceNumber !== "string" || !invoiceNumber || invoiceNumber.length > 200 ||
        typeof transactionId !== "string" || !transactionId.trim() || transactionId.length > 200) {
        throw new BadRequestException("Thông báo SePay thiếu mã giao dịch hoặc đơn hàng");
    }

    const existingPromise = inFlightOrders.get(invoiceNumber);
    if (existingPromise) {
        return existingPromise;
    }

    const work = runProcessOrderPaid(payload, invoiceNumber, transactionId).finally(() => {
        if (inFlightOrders.get(invoiceNumber) === work) {
            inFlightOrders.delete(invoiceNumber);
        }
    });
    inFlightOrders.set(invoiceNumber, work);
    return work;
}

async function runProcessOrderPaid(payload, invoiceNumber, transactionId) {

    const prisma = require("../../config/prisma");
    const ensurePaymentIndexes = require("./paymentIndexes");
    const { expireInTransaction, hasValidReservation, releaseReservationInTransaction, validateBookingReservation, finalizeBookingReservation } = require("../user/order.service");
    const { releaseWaitingRoomSlot } = require("../user/waitingRoom.service");
    await ensurePaymentIndexes();
    for (let attempt = 0; ; attempt += 1) {
    try {
        let paidContext = null;
        let notifyContext = null;
        let topupContext = null;
        const result = await prisma.$transaction(async (tx) => {            const existing = await tx.sePayNotification.findUnique({ where: { transactionId } });
            if (existing) {
                if (existing.invoiceNumber !== invoiceNumber) {
                    throw new BadRequestException("Mã giao dịch SePay không khớp đơn hàng");
                }
                return existing;
            }
            const receipt = {
                transactionId,
                invoiceNumber,
                amount: String(payload.order?.order_amount ?? "").slice(0, 100),
                currency: String(payload.order?.order_currency ?? "").slice(0, 20),
                outcome: "REVIEW_REQUIRED",
                reason: "UNKNOWN_ORDER",
            };
            // Đơn mua vé BÁN LẠI (ResaleOrder) - thanh toán qua cổng SePay
            const resaleOrder = await tx.resaleOrder.findUnique({
                where: { orderCode: invoiceNumber },
            });
            if (resaleOrder) {
                const { processResaleOrderPaid } = require("../resale/resaleOrder.ipn");
                const result = await processResaleOrderPaid(tx, { payload, receipt, transactionId, invoiceNumber, resaleOrder });
                // Thông báo realtime cho người mua/người bán (sau khi commit).
                if (result?.outcome === "APPLIED") {
                    notifyContext = { resaleOrderId: resaleOrder.id };
                }
                return result;
            }
            // Nạp tiền vào ví điện tử (mã tham chiếu NPT-...)
            const walletTopup = await tx.walletTopup.findUnique({ where: { reference: invoiceNumber } });
            if (walletTopup) {
                try {
                    validatePaidIpn(payload, { orderCode: walletTopup.reference, totalAmount: walletTopup.amount });
                } catch (error) {
                    if (!(error instanceof BadRequestException)) throw error;
                    receipt.reason = "PAYMENT_MISMATCH";
                    return tx.sePayNotification.create({ data: receipt });
                }
                // Lượt nạp đã quá hạn nhưng cổng vẫn xác nhận đã thu tiền: vẫn cộng
                // vào ví để khách không bị mất tiền (completeTopup nhận cả EXPIRED).
                const walletService = require("../wallet/wallet.service");
                const credited = await walletService.completeTopup(tx, { topup: walletTopup, transactionId });
                if (!credited) {
                    // Lượt nạp đã được xử lý (PAID/CANCELLED) bởi thông báo trước đó.
                    receipt.reason = "ORDER_NOT_PAYABLE";
                    return tx.sePayNotification.create({ data: receipt });
                }
                topupContext = { userId: walletTopup.userId, amount: walletTopup.amount, reference: walletTopup.reference };
                receipt.outcome = "APPLIED";
                receipt.reason = null;
                return tx.sePayNotification.create({ data: receipt });
            }
            const reservation = await tx.bookingReservation.findUnique({ where: { reference: invoiceNumber } });
            if (reservation) {
                try {
                    validatePaidIpn(payload, { ...reservation, orderCode: reservation.reference });
                } catch (error) {
                    if (!(error instanceof BadRequestException)) throw error;
                    receipt.reason = "PAYMENT_MISMATCH";
                    return tx.sePayNotification.create({ data: receipt });
                }
                const now = new Date();
                if (reservation.status === "PENDING_PAYMENT" && reservation.expiresAt <= now) {
                    await releaseReservationInTransaction(tx, reservation.id, "EXPIRED", now);
                }
                if (reservation.status !== "PENDING_PAYMENT" || reservation.expiresAt <= now) {
                    receipt.reason = "ORDER_NOT_PAYABLE";
                    if (reservation.orderId) {
                        await tx.payment.create({
                            data: { orderId: reservation.orderId, transactionCode: transactionId, amount: reservation.totalAmount, method: "SEPAY", status: "REVIEW_REQUIRED" },
                        });
                    }
                    return tx.sePayNotification.create({ data: receipt });
                }
                try {
                    await validateBookingReservation(tx, reservation);
                } catch (error) {
                    if (!(error instanceof ConflictException)) throw error;
                    receipt.reason = "INVALID_RESERVATION";
                    return tx.sePayNotification.create({ data: receipt });
                }
                const order = await finalizeBookingReservation(tx, reservation, now);
                paidContext = { eventId: reservation.eventId, userId: reservation.userId, amount: reservation.totalAmount, orderCode: order.orderCode, orderId: order.id };
                await tx.payment.create({
                    data: { orderId: order.id, transactionCode: transactionId, amount: reservation.totalAmount, method: "SEPAY", status: "SUCCESS", paidAt: now },
                });
                receipt.outcome = "APPLIED";
                receipt.reason = null;
                return tx.sePayNotification.create({ data: receipt });
            }
            const order = await tx.order.findUnique({
                where: { orderCode: invoiceNumber },
                include: { orderItems: { include: { tickets: { include: { seat: true } }, ticketType: { include: { zone: true } } } } },
            });
            if (!order) return tx.sePayNotification.create({ data: receipt });

            try {
                validatePaidIpn(payload, order);
            } catch (error) {
                if (!(error instanceof BadRequestException)) throw error;
                receipt.reason = "PAYMENT_MISMATCH";
                return tx.sePayNotification.create({ data: receipt });
            }
            const now = new Date();
            if (order.status === "PENDING_PAYMENT" && order.expiresAt && order.expiresAt <= now) {
                await expireInTransaction(tx, order.id, now);
            }
            if (order.status !== "PENDING_PAYMENT" || !order.expiresAt || order.expiresAt <= now) {
                receipt.reason = "ORDER_NOT_PAYABLE";
                await tx.payment.create({
                    data: { orderId: order.id, transactionCode: transactionId, amount: order.totalAmount, method: "SEPAY", status: "REVIEW_REQUIRED" },
                });
                return tx.sePayNotification.create({ data: receipt });
            }
            if (!await hasValidReservation(tx, order)) {
                receipt.reason = "INVALID_RESERVATION";
                await tx.payment.create({
                    data: { orderId: order.id, transactionCode: transactionId, amount: order.totalAmount, method: "SEPAY", status: "REVIEW_REQUIRED" },
                });
                return tx.sePayNotification.create({ data: receipt });
            }
            await fulfillPaidOrder(tx, { order, method: "SEPAY", transactionCode: transactionId, now });
            paidContext = {
                eventId: order.orderItems?.[0]?.ticketType?.eventId || null,
                userId: order.userId,
                amount: order.totalAmount,
                orderCode: order.orderCode,
                orderId: order.id,
            };
            receipt.outcome = "APPLIED";
            receipt.reason = null;
            return tx.sePayNotification.create({ data: receipt });
        });
        if (result.outcome === "REVIEW_REQUIRED") {
            console.error("[SePay] Giao dịch cần đối soát thủ công:", result.transactionId, result.invoiceNumber, result.reason);
        }
        if (paidContext?.eventId && paidContext?.userId) {
            releaseWaitingRoomSlot(paidContext.eventId, paidContext.userId).catch(() => {});
        }
        // Gửi thông báo realtime thanh toán thành công (nếu cấu hình cho phép)
        if (paidContext?.userId) {
            await notifyPaymentSuccess({
                userId: paidContext.userId,
                orderCode: paidContext.orderCode || invoiceNumber,
                orderId: paidContext.orderId,
                eventId: paidContext.eventId,
                amount: paidContext.amount,
            });
        }
        // Nạp tiền ví: thông báo realtime sau khi commit.
        if (topupContext?.userId) {
            try {
                const notificationService = require("../notification/notification.service");
                await notificationService.notify({
                    type: "WALLET_TOPUP_SUCCESS",
                    userId: topupContext.userId,
                    title: "Nạp tiền thành công",
                    body: `Ví của bạn đã được cộng ${formatVND(topupContext.amount)}.`,
                    link: "/wallet",
                    metadata: { reference: topupContext.reference, amount: topupContext.amount },
                });
            } catch (error) {
                console.error("[Notification] Gửi thông báo nạp tiền lỗi:", error.code || error.name || error.message);
            }
        }
        // Giao dịch bán lại: thông báo người mua/người bán (sau khi commit).
        if (notifyContext?.resaleOrderId) {
            await notifyResalePurchaseSuccess(notifyContext.resaleOrderId);
        }
        return result;
    } catch (error) {
        if (error.code === "P2034" && attempt < 4) continue;
        if (error.code === "P2002") {
            const existing = await prisma.sePayNotification.findUnique({ where: { transactionId } });
            if (existing && existing.invoiceNumber === invoiceNumber) return existing;
            if (existing) throw new BadRequestException("Mã giao dịch SePay không khớp đơn hàng");
            if (attempt < 4) continue;
        }
        throw error;
    }
    }
}

async function handleIpn(payload, secret) {
    authenticateIpn(secret);
    return processOrderPaid(payload);
}

async function syncOrderWithSePay(invoiceNumber) {
    if (typeof invoiceNumber !== "string" || !invoiceNumber) return null;
    let config;
    try {
        config = getConfig();
    } catch {
        return null;
    }
    const client = new SePayPgClient({
        env: config.env,
        merchant_id: config.merchantId,
        secret_key: config.secretKey,
    });
    let response;
    try {
        response = await client.order.retrieve(invoiceNumber);
    } catch {
        return null;
    }
    const orderData = response?.data?.data || response?.data;
    if (!orderData || orderData.order_status !== "CAPTURED") return null;
    const transactions = Array.isArray(orderData.transactions) ? orderData.transactions : [];
    const approvedTx = transactions.find(
        (tx) => tx?.transaction_status === "APPROVED" && tx?.transaction_type === "PAYMENT" && tx?.id
    );
    if (!approvedTx) return null;
    return processOrderPaid({
        notification_type: "ORDER_PAID",
        order: {
            order_invoice_number: orderData.order_invoice_number,
            order_status: orderData.order_status,
            order_currency: orderData.order_currency,
            order_amount: orderData.order_amount,
        },
        transaction: {
            transaction_id: approvedTx.id,
            transaction_status: approvedTx.transaction_status,
            transaction_type: approvedTx.transaction_type,
            transaction_currency: approvedTx.transaction_currency,
            transaction_amount: approvedTx.transaction_amount,
        },
    });
}

module.exports = { checkoutFields, authenticateIpn, validatePaidIpn, handleIpn, syncOrderWithSePay, fulfillPaidOrder };