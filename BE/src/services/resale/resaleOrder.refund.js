const {
    assertId,
    prisma,
    ConflictException,
    NotFoundException,
} = require("./resaleOrder.shared");

/**
 * Hoàn tiền cho đơn mua vé bán lại đã thanh toán nhưng không chuyển được vé.
 *
 * Khi nào cần dùng:
 * - IPN SePay đến muộn, lúc đó tin bán đã bị kéo về AVAILABLE (người mua
 *   khác đã huỷ đơn) hoặc vé đã check-in -> không thể chuyển quyền sở hữu.
 * - Đơn ở trạng thái REFUND_PENDING được tạo ra trong trường hợp đó.
 *
 * Hàm này:
 * - Ghi nhận cần hoàn tiền qua cổng ngân hàng (thanh toán qua SePay).
 * - Đưa đơn về trạng thái REFUNDED.
 *
 * Idempotent: gọi lại trên đơn đã REFUNDED sẽ không làm thay đổi gì.
 */
async function refundResaleOrder({ orderId, reason = "Vé không còn khả dụng để chuyển" }) {
    assertId(orderId, "ID đơn hàng");

    return prisma.$transaction(async (tx) => {
        const order = await tx.resaleOrder.findUnique({
            where: { id: orderId },
            include: { resale: true },
        });

        if (!order) throw new NotFoundException("Không tìểm thấy đơn mua vé bán lại");

        if (order.status === "REFUNDED") {
            return { id: order.id, status: "REFUNDED", alreadyRefunded: true };
        }

        if (order.status !== "REFUND_PENDING" && order.status !== "PAID") {
            throw new ConflictException(
                "Đơn hàng không ở trạng thái có thể hoàn tiền"
            );
        }

        // Đơn thanh toán qua SePay: cần hoàn tiền qua cổng ngân hàng,
        // nên chỉ ghi nhận trạng thái, admin sẽ xử lý hoàn tiền thủ công.

        const updated = await tx.resaleOrder.updateMany({
            where: {
                id: orderId,
                status: { in: ["REFUND_PENDING", "PAID"] },
            },
            data: { status: "REFUNDED" },
        });

        if (!updated.count) {
            throw new ConflictException("Đơn hàng vừa được cập nhật, vui lòng thử lại");
        }

        // Trả tin bán về sàn nếu nó vẫn đang ở RESERVED.
        await tx.reSale.updateMany({
            where: { id: order.resaleId, status: "RESERVED" },
            data: { status: "AVAILABLE" },
        });

        return {
            id: order.id,
            status: "REFUNDED",
            alreadyRefunded: false,
            method: order.method,
            amount: order.totalAmount,
            reason,
        };
    }).catch((error) => {
        if (error?.code === "P2034") {
            throw new ConflictException("Đơn hàng đang được xử lý, vui lòng thử lại");
        }
        throw error;
    });
}

/**
 * Hoàn tiền tự động cho các đơn bán lại đã thanh toán nhưng không chuyển
 * được vé (đơn ở trạng thái REFUND_PENDING).
 *
 * Hàm này được gọi định kỳ bởi job đối soát.
 */
async function refundPendingResaleOrders() {
    const orders = await prisma.resaleOrder.findMany({
        where: { status: "REFUND_PENDING" },
        select: { id: true },
        take: 100,
    });

    let refunded = 0;
    for (const order of orders) {
        try {
            const result = await refundResaleOrder({ orderId: order.id });
            if (!result.alreadyRefunded) refunded += 1;
        } catch {
            // Bỏ qua, thử lại ở vòng lặp sau.
        }
    }

    return refunded;
}

module.exports = { refundResaleOrder, refundPendingResaleOrders };
