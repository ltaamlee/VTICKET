const {
    HOLD_MS,
    assertId,
    crypto,
    prisma,
    paymentService,
    BadRequestException,
    ConflictException,
    NotFoundException,
} = require("./resaleOrder.shared");
const { cancelResaleOrder } = require("./resaleOrder.cancel");
const generateOrderCode = require("../../utils/orderCode");

/**
 * Lấy chi tiết đơn mua vé bán lại của người dùng.
 */
async function getResaleOrder({ userId, orderId, sync = false }) {
    assertId(userId, "ID người dùng");
    assertId(orderId, "ID đơn hàng");

    let order = await prisma.resaleOrder.findFirst({
        where: { id: orderId, userId },
        include: {
            resale: { include: { ticket: require("./resaleOrder.shared").ticketDetails } },
        },
    });

    if (!order) throw new NotFoundException("Không tìm thấy đơn mua vé bán lại");

    // Đơn đã hết hạn -> trả vé về cho người bán ngay.
    if (order.status === "PENDING_PAYMENT" && order.expiresAt && order.expiresAt <= new Date()) {
        await cancelResaleOrder({ userId, orderId, status: "EXPIRED" });
        order = await prisma.resaleOrder.findFirst({
            where: { id: orderId, userId },
            include: {
                resale: { include: { ticket: require("./resaleOrder.shared").ticketDetails } },
            },
        });
    }

    // Quay lại từ cổng thanh toán: đối soát chủ động với SePay phòng khi IPN
    // đến trễ (mạng chập chờn, SePay bị chậm gửi). Không có bước này thì trang
    // thanh toán sẽ hiển thị "chờ thanh toán" mãi dù tiền đã vào tài khoản.
    if (sync && order.status === "PENDING_PAYMENT") {
        const { syncResaleOrderWithSePay } = require("./resaleOrder.ipn");
        await syncResaleOrderWithSePay(order.orderCode);
        order = await prisma.resaleOrder.findFirst({
            where: { id: orderId, userId },
            include: {
                resale: { include: { ticket: require("./resaleOrder.shared").ticketDetails } },
            },
        });

        // Đơn đã thanh toán trong lúc đối soát -> tải lại để lấy mã QR mới.
        if (order.status !== "PAID") {
            order = { ...order, resale: { ...order.resale, ticket: { ...order.resale.ticket, qrToken: null } } };
        }
    }

    // Đơn chưa thanh toán: KHÔNG trả qrToken (mã QR của người bán).
    // Nếu trả, người mua có thể chụp QR để check-in trước khi đã trả tiền.
    if (order.status !== "PAID") {
        order = { ...order, resale: { ...order.resale, ticket: { ...order.resale.ticket, qrToken: null } } };
    }

    return order;
}

/**
 * Khởi tạo thanh toán cho đơn mua vé bán lại qua cổng SePay.
 */
async function checkoutResaleOrder({ userId, orderId }) {
    assertId(userId, "ID người dùng");
    assertId(orderId, "ID đơn hàng");

    const order = await getResaleOrder({ userId, orderId });

    if (order.status !== "PENDING_PAYMENT") {
        throw new ConflictException("Đơn hàng không còn trong thời gian thanh toán");
    }

    if (!order.expiresAt || order.expiresAt <= new Date()) {
        await cancelResaleOrder({ userId, orderId, status: "EXPIRED" });
        throw new ConflictException("Đơn hàng đã hết thời gian thanh toán");
    }

    return paymentService.checkoutFields(
        {
            id: order.id,
            orderCode: order.orderCode,
            userId: order.userId,
            // totalAmount đã là số nguyên trong DB (đã làm tròn lúc tạo đơn).
            // Không làm tròn lại ở đây để giá trị gửi cổng thanh toán khớp
            // chính xác với giá trị dùng để đối soát IPN.
            totalAmount: order.totalAmount,
        },
        {
            returnPath: `/resales/orders/${encodeURIComponent(order.id)}`,
            description: `Thanh toan don hang ve ban lai ${order.orderCode}`,
        }
    );
}


async function finalizeResalePurchase(tx, { resaleOrderId, transactionId }) {
    const order = await tx.resaleOrder.findUnique({
        where: { id: resaleOrderId },
        include: { resale: { include: { ticket: { include: { ticketType: true } } } } },
    });

    if (!order) throw new NotFoundException("Không tìm thấy đơn hàng");

    const listing = order.resale;
    const now = new Date();

    // Kiểm tra trạng thái tin bán TRƯỚC khi claim để có thông báo lỗi rõ ràng.
    if (!listing || listing.status !== "RESERVED") {
        throw new ConflictException(
            "Vé vừa được người khác mua",
            "RESALE_LISTING_UNAVAILABLE"
        );
    }

    // Vé đã check-in thì không thể chuyển quyền sở hữu.
    if (listing.ticket?.status !== "RESERVED" || listing.ticket?.checkInAt) {
        throw new ConflictException(
            "Không thể chuyển quyền sở hữu vé",
            "RESALE_TICKET_UNAVAILABLE"
        );
    }

    const newTicketCode = `T${crypto.randomBytes(16).toString("hex").toUpperCase()}`;
    const newQrToken = crypto.randomBytes(32).toString("hex");

    const claimed = await tx.reSale.updateMany({
        where: { id: listing.id, status: "RESERVED" },
        data: { status: "SOLD", buyerId: order.userId, qrCode: newQrToken },
    });

    if (!claimed.count) {
        // Có thể vừa bị người khác thao tác -> cùng xử lý như trên.
        throw new ConflictException(
            "Vé vừa được người khác mua",
            "RESALE_LISTING_UNAVAILABLE"
        );
    }

    const transferred = await tx.ticket.updateMany({
        where: {
            id: listing.ticketId,
            userId: listing.sellerId,
            status: "RESERVED",
            checkInAt: undefined,
        },
        data: {
            userId: order.userId,
            status: "ISSUED",
            issuedAt: now,
            ticketCode: newTicketCode,
            qrToken: newQrToken,
        },
    });

    if (!transferred.count) {
        throw new ConflictException(
            "Không thể chuyển quyền sở hữu vé",
            "RESALE_TICKET_UNAVAILABLE"
        );
    }

    // Tao mot don hang (Order) + Payment giong don mua ve thuong.
    //
    // Ly do: don mua ve ban lai la mot giao dich da thu tien that, nen phai
    // co bang ghi thanh toan de:
    //  - Bao cao doanh thu (Admin dashboard lay tong tu bang `payments`) khong
    //    bo sot tien mua ve ban lai.
    //  - Job gui email ve (ticketEmail) lay du lieu tu `orders` + `orderItems`,
    //    nen nghieu mua se khong nhan duoc email ve.
    //  - Ngan hang/ke toan doi soat duoc mot ma giao dich chuan (VTK-...).
    const unitPrice = Math.round(Number(listing.price ?? order.totalAmount));
    const orderItemQuantity = 1;
    const subtotal = unitPrice * orderItemQuantity;

    const createdOrder = await tx.order.create({
        data: {
            userId: order.userId,
            orderCode: generateOrderCode(now),
            totalAmount: subtotal,
            status: "PAID",
            expiresAt: null,
        },
    });

    const createdOrderItem = await tx.orderItem.create({
        data: {
            orderId: createdOrder.id,
            ticketTypeId: listing.ticket.ticketTypeId,
            quantity: orderItemQuantity,
            unitPrice,
            subtotal,
        },
    });

    // Lien ket ve moi phat hanh vao OrderItem de viec theo doi/gui email nhat quyen.
    await tx.ticket.updateMany({
        where: { id: listing.ticketId },
        data: { orderItemId: createdOrderItem.id },
    });

    // Bang ghi thanh toan (Payment) de doanh thu duoc ghi nhan dung.
    await tx.payment.create({
        data: {
            orderId: createdOrder.id,
            transactionCode: transactionId || `RESALE-${order.orderCode}`,
            amount: subtotal,
            method: "SEPAY",
            status: "SUCCESS",
            paidAt: now,
        },
    });

    // Yeu cau gui email ve cho nguoi mua (worker xu ly qua Redis/BullMQ).
    await tx.ticketEmailDelivery.create({ data: { orderId: createdOrder.id } });

    // Ghi tiền vào ví: người bán nhận sellerAmount, Admin (ví hệ thống) nhận phí sàn.
    // IdempotencyKey theo đơn bán lại nên IPN lặp lại không ghi trùng.
    const walletService = require("../wallet/wallet.service");

    await walletService.creditWallet(tx, {
        userId: listing.sellerId,
        amount: order.sellerAmount,
        type: "RESALE_SALE",
        description: `Bán vé lại đơn ${order.orderCode}`,
        referenceType: "RESALE_ORDER",
        referenceId: order.id,
        idempotencyKey: `RESALE_SALE:${order.id}`,
    });

    if (order.platformFee > 0) {
        await walletService.creditPlatformFee(tx, {
            amount: order.platformFee,
            referenceType: "RESALE_ORDER",
            referenceId: order.id,
            description: `Phí sàn đơn bán lại ${order.orderCode}`,
        });
    }

    // Thông báo realtime cho người bán và người mua.
    //
    // QUAN TRỌNG: gọi sau khi transaction đã COMMIT, không gọi bên trong tx.
    // - Gọi trong tx kéo dài thời gian giữ transaction -> tăng rủi ro timeout.
    // - `notifyResaleParticipants` gọi notificationService.notify() -> đọc/ghi DB
    //   ngoài transaction, có thể chạy song song và gây lỗi "transaction already
    //   closed" làm rollback cả giao dịch đã thanh toán thành công.
    // Thông báo sẽ được gửi bởi payment.service (notifyResalePurchaseSuccess)
    // ngay sau khi commit.

    return { ticketCode: newTicketCode, qrToken: newQrToken };
}

async function notifyResaleParticipants({
    sellerId,
    buyerId,
    ticketId,
    orderCode,
    sellerAmount,
    totalAmount,
}) {
    try {
        const { notifyResaleSold, notifyResalePaymentSuccess, getEventName } =
            require("./resaleOrder.notify");

        const eventName = await getEventName(ticketId);

        await notifyResaleSold({
            sellerId,
            buyerId,
            orderCode,
            amount: sellerAmount,
            eventName,
        });

        await notifyResalePaymentSuccess({
            buyerId,
            orderCode,
            amount: totalAmount,
            eventName,
        });
    } catch (error) {
        console.error(
            "[Notification] Gửi thông báo giao dịch bán lại lỗi:",
            error.code || error.name || error.message
        );
    }
}

module.exports = {
    getResaleOrder,
    checkoutResaleOrder,
    finalizeResalePurchase,
    cancelResaleOrder,
    notifyResaleParticipants,
};
