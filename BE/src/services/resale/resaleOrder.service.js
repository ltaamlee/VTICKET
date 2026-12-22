const {
    HOLD_MS,
    assertId,
    getPlatformFeeRate,
    crypto,
    prisma,
    generateOrderCode,
    paymentService,
    BadRequestException,
    ConflictException,
    NotFoundException,
} = require("./resaleOrder.shared");
const { resolveEventResale } = require("../../shared/resalePolicy");

/**
 * Tạo đơn mua vé bán lại (chưa thanh toán).
 *
 * Vé được "giữ" cho người mua trong thời gian thanh toán:
 * - listing.status -> RESERVED
 * - tạo ResaleOrder với status PENDING_PAYMENT
 */
async function createResaleOrder({ userId, resaleId }) {
    assertId(userId, "ID người dùng");
    assertId(resaleId, "ID tin đăng");

    const paymentMethod = "SEPAY";

    const listing = await prisma.reSale.findUnique({
        where: { id: resaleId },
        include: { ticket: { include: { event: true } } },
    });

    if (!listing || listing.status !== "AVAILABLE") {
        throw new NotFoundException("Tin bán không còn khả dụng");
    }

    if (listing.sellerId === userId) {
        throw new ConflictException("Bạn không thể mua vé do mình đăng bán");
    }

    const now = new Date();

    if (
        listing.ticket.status !== "RESERVED" ||
        listing.ticket.userId !== listing.sellerId ||
        listing.ticket.checkInAt ||
        listing.ticket.event.status !== "APPROVED" ||
        listing.ticket.event.endAt <= now
    ) {
        throw new ConflictException("Vé trong tin bán không còn đủ điều kiện giao dịch");
    }

    // Chính sách resale có thể vừa bị thay đổi (Admin tắt sàn, BTC tắt resale,
    // quá hạn chót) sau khi tin bán đã được tạo -> chặn mua.
    const policy = await resolveEventResale(listing.ticket.event, { now });

    if (!policy.enabled) {
        throw new ConflictException(policy.reason);
    }

    const feeRate = await getPlatformFeeRate();
    // Làm tròn DUY NHẤT một lần tại đây. Giá trị ghi vào DB là số nguyên và
    // được dùng lại nguyên vẹn cho cả checkout lẫn đối soát IPN, nên cổng
    // thanh toán và IPN luôn khớp (không có sai số làm tròn lặp lại).
    const totalAmount = Math.round(Number(listing.price));
    const platformFee = Math.round(totalAmount * (feeRate / 100));
    const sellerAmount = Math.max(0, totalAmount - platformFee);
    const expiresAt = new Date(now.getTime() + HOLD_MS);

    return prisma.$transaction(async (tx) => {
        // Giữ vé cho người mua
        const reserved = await tx.reSale.updateMany({
            where: { id: resaleId, status: "AVAILABLE" },
            data: { status: "RESERVED" },
        });

        if (!reserved.count) {
            throw new ConflictException("Vé vừa được người khác mua");
        }

        const orderData = {
            orderCode: generateOrderCode(now),
            userId,
            totalAmount,
            platformFee,
            sellerAmount,
            method: "SEPAY",
            status: "PENDING_PAYMENT",
            expiresAt,
        };

        return tx.resaleOrder.upsert({
            where: { resaleId },
            create: {
                resaleId,
                ...orderData,
            },
            update: {
                ...orderData,
                paidAt: null,
            },
        });
    }).then(async (order) => {
        // Thông báo realtime cho người bán: có người đang mua vé của họ
        try {
            const { notifyResaleCreated } = require("./resaleOrder.notify");

            await notifyResaleCreated({
                sellerId: listing.sellerId,
                orderCode: order.orderCode,
                amount: totalAmount,
                eventName: listing.ticket?.event?.name || null,
            });
        } catch (error) {
            console.error(
                "[Notification] Gửi thông báo tạo đơn bán lại lỗi:",
                error.code || error.name || error.message
            );
        }

        return order;
    }).catch((error) => {
        if (error?.code === "P2034") {
            throw new ConflictException("Vé vừa được người khác xử lý, vui lòng thử lại");
        }
        throw error;
    });
}

module.exports = { createResaleOrder };

