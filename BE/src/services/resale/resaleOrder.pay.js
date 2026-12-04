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

/**
 * Lấy chi tiết đơn mua vé bán lại của người dùng.
 */
async function getResaleOrder({ userId, orderId }) {
    assertId(userId, "ID người dùng");
    assertId(orderId, "ID đơn hàng");

    const order = await prisma.resaleOrder.findFirst({
        where: { id: orderId, userId },
        include: {
            resale: { include: { ticket: require("./resaleOrder.shared").ticketDetails } },
        },
    });

    if (!order) throw new NotFoundException("Không tìm thấy đơn mua vé bán lại");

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

/**
 * Chuyển quyền sở hữu vé cho người mua khi thanh toán thành công.
 *
 * Mã vé và QR được tạo MỚI hoàn toàn cho người mua.
 *
 * Lưu ý về race condition:
 * - Người mua A đang thanh toán thì người mua B huỷ đơn -> tin bán bị kéo về
 *   AVAILABLE. Khi đó `ReSale` không còn ở trạng thái RESERVED nên không thể
 *   chuyển vé. Thay vì ném lỗi làm rollback toàn bộ transaction (khiến tiền
 *   SePay đã thu nhưng giao dịch bị hủy), hàm ném lỗi có mã
 *   RESALE_LISTING_UNAVAILABLE để tầng trên xử lý hoàn tiền.
 * - Tương tự, nếu vé đã được check-in thì không thể chuyển.
 */
async function finalizeResalePurchase(tx, { resaleOrderId }) {
    const order = await tx.resaleOrder.findUnique({
        where: { id: resaleOrderId },
        include: { resale: { include: { ticket: true } } },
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

    // TODO(ví điện tử đã bị gỡ): tiền bán vé của người bán hiện chưa có nơi lưu.
    // Cần triển khai luồng chi trả (SellerPayout / chuyển khoản ngân hàng) sau.

    return {
        ticketCode: newTicketCode,
        qrToken: newQrToken,
        // Thông tin để tầng trên gửi thông báo SAU KHI transaction đã commit.
        notify: {
            sellerId: listing.sellerId,
            buyerId: order.userId,
            ticketId: listing.ticketId,
            orderCode: order.orderCode,
            sellerAmount: order.sellerAmount,
            totalAmount: order.totalAmount,
        },
    };
}

/**
 * Gửi thông báo realtime cho cả người bán và người mua sau khi giao dịch
 * bán lại hoàn tất. Lỗi thông báo không được làm fail giao dịch.
 *
 * Hàm này được gọi SAU khi transaction đã commit để tránh đọc dữ liệu
 * chưa ghi nhận (và tránh giữ transaction mở lâu do gọi hệ thống thông báo).
 */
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
    cancelResaleOrder: require("./resaleOrder.cancel").cancelResaleOrder,
};
