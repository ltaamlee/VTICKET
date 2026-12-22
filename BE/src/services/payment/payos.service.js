const { PayOS } = require("@payos/node");
const prisma = require("../../config/prisma");
const {
    AppException,
    BadRequestException,
    ConflictException,
    NotFoundException,
} = require("../../exceptions");

/**
 * Tích hợp cổng thanh toán PayOS cho việc mua vé.
 *
 * Thiết kế tách biệt với SePay:
 *  - Mỗi lượt thanh toán PayOS tạo một PayosIntent ánh xạ mã đơn (orderCode
 *    số nguyên) -> đơn vé, nên webhook luôn xác định được đơn nào.
 *  - Khi webhook/return xác nhận đã trả, dùng chung fulfillPaidOrder để phát
 *    hành vé như SePay, nhưng ghi Payment.method = PAYOS.
 *  - Không tin Return URL: chỉ finalize khi payOS báo PAID và số tiền khớp.
 */

function getConfig() {
    const { PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY, FRONTEND_URL } = process.env;
    if (!PAYOS_CLIENT_ID || !PAYOS_API_KEY || !PAYOS_CHECKSUM_KEY || !FRONTEND_URL) {
        throw new AppException("Thiếu cấu hình PayOS trong biến môi trường", 503);
    }
    return {
        clientId: PAYOS_CLIENT_ID,
        apiKey: PAYOS_API_KEY,
        checksumKey: PAYOS_CHECKSUM_KEY,
        frontendUrl: FRONTEND_URL.replace(/\/+$/, ""),
    };
}

let client = null;
function getClient() {
    const config = getConfig();
    if (!client) {
        client = new PayOS({
            clientId: config.clientId,
            apiKey: config.apiKey,
            checksumKey: config.checksumKey,
        });
    }
    return client;
}

// payOS yêu cầu orderCode là số nguyên dương; sinh mã ngẫu nhiên an toàn.
function generatePayosOrderCode() {
    return Math.floor(Math.random() * 9_000_000_000) + 1_000_000_000;
}

/**
 * Tạo link thanh toán PayOS cho một đơn vé đang chờ thanh toán.
 * Trả về { checkoutUrl, qrCode, orderCode, paymentLinkId, amount }.
 */
async function createPayosCheckout({ userId, orderId }) {
    const ensurePaymentIndexes = require("./paymentIndexes");
    await ensurePaymentIndexes();
    // Tôn trọng công tắc bật/tắt PayOS trong System Setting của Admin.
    const adminSystem = require("../admin/adminSystem.service");
    const paymentSetting = await adminSystem.getSetting("payment");
    if (paymentSetting?.providers?.PAYOS?.enabled !== true) {
        throw new ConflictException("Cổng thanh toán PayOS hiện đã bị tạm khoá");
    }
    const order = await prisma.order.findFirst({
        where: { id: orderId, userId },
        select: { id: true, orderCode: true, totalAmount: true, status: true, expiresAt: true },
    });
    // Lượt giữ vé chưa chốt thành Order vẫn phải thanh toán được qua PayOS.
    const reservation = order ? null : await prisma.bookingReservation.findFirst({
        where: { id: orderId, userId },
        select: { id: true, reference: true, totalAmount: true, status: true, expiresAt: true },
    });
    if (!order && !reservation) throw new NotFoundException("Không tìm thấy đơn hàng");
    const target = order || {
        id: reservation.id,
        orderCode: reservation.reference,
        totalAmount: reservation.totalAmount,
        status: reservation.status,
        expiresAt: reservation.expiresAt,
    };
    if (target.status !== "PENDING_PAYMENT" || !target.expiresAt || target.expiresAt <= new Date()) {
        throw new ConflictException("Đơn hàng không còn trong thời gian thanh toán");
    }
    if (!Number.isSafeInteger(target.totalAmount) || target.totalAmount <= 0) {
        throw new BadRequestException("Số tiền đơn hàng không hợp lệ");
    }

    const config = getConfig();
    return createPayosLink({
        userId,
        targetType: "ORDER",
        targetId: target.id,
        amount: target.totalAmount,
        description: `VTK${target.orderCode}`.slice(0, 25),
        expiresAt: target.expiresAt,
        returnPath: `/orders/${target.id}`,
        config,
    });
}

/**
 * Tạo link thanh toán PayOS cho việc nạp tiền vào ví.
 */
async function createPayosTopup({ userId, role, amount }) {
    const walletService = require("../wallet/wallet.service");
    const topup = await walletService.createTopup(userId, amount, { provider: "PAYOS" });
    const config = getConfig();
    const walletPath = role === "ORGANIZER" ? "/organizer/wallet" : role === "ADMIN" ? "/admin/wallet" : "/wallet";
    const link = await createPayosLink({
        userId,
        targetType: "TOPUP",
        targetId: topup.id,
        amount: topup.amount,
        description: `NAP ${topup.reference}`.slice(0, 25),
        expiresAt: topup.expiresAt,
        returnPath: `${walletPath}?topup=${encodeURIComponent(topup.reference)}`,
        config,
    });
    return {
        ...link,
        topup: { id: topup.id, reference: topup.reference, amount: topup.amount, expiresAt: topup.expiresAt },
    };
}

/**
 * Tạo (hoặc tái sử dụng) link PayOS cho một đích thanh toán (đơn vé hoặc nạp ví).
 */
async function createPayosLink({ userId, targetType, targetId, amount, description, expiresAt, returnPath, config }) {
    // Intent đang mở cho cùng đích thì tái sử dụng để không tạo link trùng.
    const existing = await prisma.payosIntent.findFirst({
        where: { targetType, targetId, status: "PENDING" },
        orderBy: { createdAt: "desc" },
    });
    if (existing?.checkoutUrl) {
        return {
            checkoutUrl: existing.checkoutUrl,
            qrCode: existing.qrCode,
            orderCode: existing.orderCode,
            paymentLinkId: existing.paymentLinkId,
            amount: existing.amount,
        };
    }

    const orderCode = generatePayosOrderCode();
    const payos = getClient();
    const returnUrl = new URL(`${config.frontendUrl}${returnPath}`);
    returnUrl.searchParams.set("payment", "success");
    returnUrl.searchParams.set("provider", "payos");
    const cancelUrl = new URL(`${config.frontendUrl}${returnPath}`);
    cancelUrl.searchParams.set("payment", "cancel");
    cancelUrl.searchParams.set("provider", "payos");
    const link = await payos.paymentRequests.create({
        orderCode,
        amount,
        description,
        returnUrl: returnUrl.toString(),
        cancelUrl: cancelUrl.toString(),
        expiredAt: Math.floor(expiresAt.getTime() / 1000),
    });

    await prisma.payosIntent.create({
        data: {
            orderCode,
            targetType,
            targetId,
            orderId: targetType === "ORDER" ? targetId : null,
            userId,
            amount,
            paymentLinkId: link.paymentLinkId || null,
            checkoutUrl: link.checkoutUrl || null,
            qrCode: link.qrCode || null,
            status: "PENDING",
        },
    });

    return {
        checkoutUrl: link.checkoutUrl,
        qrCode: link.qrCode,
        orderCode,
        paymentLinkId: link.paymentLinkId,
        amount,
    };
}

/**
 * Xử lý khi payOS báo đã thanh toán cho một orderCode.
 * Idempotent nhờ PayosIntent.orderCode @unique + điều kiện status PENDING.
 */
async function applyPaidPayosIntent(intent, { transactionId, now = new Date() }) {
    const paymentService = require("./payment.service");
    const { hasValidReservation } = require("../user/order.service");

    // Nạp tiền vào ví có đích riêng: cập nhật lượt nạp + cộng ví đúng một lần.
    if (intent.targetType === "TOPUP") {
        return applyPaidTopupIntent(intent, { transactionId, now });
    }

    let paidContext = null;
    const result = await prisma.$transaction(async (tx) => {
        const order = await tx.order.findUnique({
            where: { id: intent.targetId },
            include: { orderItems: { include: { tickets: { include: { seat: true } }, ticketType: { include: { zone: true } } } } },
        });
        // Thanh toán cho lượt giữ vé chưa chốt thành Order.
        if (!order) {
            const reservation = await tx.bookingReservation.findUnique({ where: { id: intent.targetId } });
            if (!reservation) return { outcome: "REVIEW_REQUIRED", reason: "UNKNOWN_ORDER" };
            if (reservation.status !== "PENDING_PAYMENT" || reservation.expiresAt <= now) {
                return { outcome: "REVIEW_REQUIRED", reason: "ORDER_NOT_PAYABLE" };
            }
            const claimed = await tx.payosIntent.updateMany({
                where: { id: intent.id, status: "PENDING" },
                data: { status: "PAID", paidAt: now },
            });
            if (!claimed.count) return { outcome: "ALREADY_PAID" };
            const { finalizeBookingReservation } = require("../user/order.service");
            const paidOrder = await finalizeBookingReservation(tx, reservation, now);
            await tx.payment.create({
                data: { orderId: paidOrder.id, transactionCode: String(transactionId || `PAYOS-${intent.orderCode}`), amount: paidOrder.totalAmount, method: "PAYOS", status: "SUCCESS", paidAt: now },
            });
            paidContext = {
                eventId: reservation.eventId,
                userId: reservation.userId,
                amount: paidOrder.totalAmount,
                orderCode: paidOrder.orderCode,
                orderId: paidOrder.id,
            };
            return { outcome: "APPLIED", order: paidOrder };
        }
        if (order.status === "PAID") return { outcome: "ALREADY_PAID", order };

        const claimed = await tx.payosIntent.updateMany({
            where: { id: intent.id, status: "PENDING" },
            data: { status: "PAID", paidAt: now },
        });
        if (!claimed.count) return { outcome: "ALREADY_PAID", order };

        if (order.status !== "PENDING_PAYMENT") {
            return { outcome: "REVIEW_REQUIRED", reason: "ORDER_NOT_PAYABLE", order };
        }
        if (!await hasValidReservation(tx, order)) {
            return { outcome: "REVIEW_REQUIRED", reason: "INVALID_RESERVATION", order };
        }

        const paidOrder = await paymentService.fulfillPaidOrder(tx, {
            order,
            method: "PAYOS",
            transactionCode: String(transactionId || `PAYOS-${intent.orderCode}`),
            now,
        });
        paidContext = {
            eventId: order.orderItems?.[0]?.ticketType?.eventId || null,
            userId: order.userId,
            amount: order.totalAmount,
            orderCode: order.orderCode,
            orderId: order.id,
        };
        return { outcome: "APPLIED", order: paidOrder };
    });

    if (paidContext) {
        const { releaseWaitingRoomSlot } = require("../user/waitingRoom.service");
        if (paidContext.eventId) releaseWaitingRoomSlot(paidContext.eventId, paidContext.userId).catch(() => {});
        try {
            const notificationService = require("../notification/notification.service");
            await notificationService.notify({
                type: "PAYMENT_SUCCESS",
                userId: paidContext.userId,
                title: "Thanh toán thành công",
                body: `Đơn hàng ${paidContext.orderCode} đã được thanh toán qua PayOS.`,
                link: `/orders/${paidContext.orderId}`,
                metadata: { orderCode: paidContext.orderCode, orderId: paidContext.orderId, amount: paidContext.amount },
            });
        } catch (error) {
            console.error("[Notification] Gửi thông báo PayOS lỗi:", error.code || error.name || error.message);
        }
    }

    return result;
}

/**
 * Cộng ví cho một lượt nạp đã được PayOS xác nhận thanh toán.
 * Idempotent nhờ completeTopup (chỉ cộng khi lượt nạp còn PENDING/EXPIRED).
 */
async function applyPaidTopupIntent(intent, { transactionId, now }) {
    const walletService = require("../wallet/wallet.service");
    const result = await prisma.$transaction(async (tx) => {
        const topup = await tx.walletTopup.findUnique({ where: { id: intent.targetId } });
        if (!topup) return { outcome: "REVIEW_REQUIRED", reason: "UNKNOWN_TOPUP" };

        const claimed = await tx.payosIntent.updateMany({
            where: { id: intent.id, status: "PENDING" },
            data: { status: "PAID", paidAt: now },
        });
        if (!claimed.count) return { outcome: "ALREADY_PAID", topup };

        const credited = await walletService.completeTopup(tx, { topup, transactionId });
        if (!credited) return { outcome: "REVIEW_REQUIRED", reason: "TOPUP_NOT_PAYABLE", topup };
        return { outcome: "APPLIED", topup };
    });

    if (result.outcome === "APPLIED") {
        try {
            const notificationService = require("../notification/notification.service");
            await notificationService.notify({
                type: "WALLET_TOPUP_SUCCESS",
                userId: result.topup.userId,
                title: "Nạp tiền thành công",
                body: `Ví của bạn đã được cộng ${new Intl.NumberFormat("vi-VN").format(result.topup.amount)} đ.`,
                link: "/wallet",
                metadata: { reference: result.topup.reference, amount: result.topup.amount },
            });
        } catch (error) {
            console.error("[Notification] Gửi thông báo nạp tiền PayOS lỗi:", error.code || error.name || error.message);
        }
    }
    return result;
}

/**
 * Xác thực và xử lý webhook PayOS. Payload đã được payOS ký checksum.
 */
async function handlePayosWebhook(payload) {
    const payos = getClient();
    let verified;
    try {
        verified = await payos.webhooks.verify(payload);
    } catch {
        throw new BadRequestException("Chữ ký webhook PayOS không hợp lệ");
    }
    if (!verified || String(verified.orderCode) !== String(payload?.data?.orderCode)) {
        throw new BadRequestException("Dữ liệu webhook PayOS không hợp lệ");
    }

    const intent = await prisma.payosIntent.findUnique({ where: { orderCode: Number(verified.orderCode) } });
    if (!intent) return { success: true, message: "Đã ghi nhận, chờ đối soát" };

    // Chỉ cộng/hoàn tất khi payOS báo thành công và số tiền khớp chính xác.
    if (payload?.success !== true || payload?.code !== "00") {
        if (payload?.code === "01" || payload?.desc === "Cancelled") {
            await prisma.payosIntent.updateMany({ where: { id: intent.id, status: "PENDING" }, data: { status: "CANCELLED" } });
        }
        return { success: true };
    }
    if (Number(verified.amount) !== Number(intent.amount)) {
        throw new BadRequestException("Số tiền webhook PayOS không khớp đơn hàng");
    }

    await applyPaidPayosIntent(intent, { transactionId: verified.reference || payload?.data?.reference });
    return { success: true };
}
/**
 * Đối soát chủ động khi người dùng quay về từ payOS (không tin return URL một mình).
 * Chỉ finalize khi payOS API trả về trạng thái PAID và đúng số tiền.
 */
async function syncPayosOrder({ userId, orderId }) {
    const intent = await prisma.payosIntent.findFirst({
        where: { targetType: "ORDER", targetId: orderId, userId },
        orderBy: { createdAt: "desc" },
    });
    return syncPayosIntent(intent);
}

/**
 * Đối soát chủ động một lượt nạp ví thanh toán qua PayOS khi người dùng quay về.
 */
async function syncPayosTopup({ userId, reference }) {
    const topup = await prisma.walletTopup.findFirst({ where: { reference, userId } });
    if (!topup) throw new NotFoundException("Không tìm thấy lượt nạp tiền");
    if (topup.status === "PAID") return { status: "PAID" };
    const intent = await prisma.payosIntent.findFirst({
        where: { targetType: "TOPUP", targetId: topup.id, userId },
        orderBy: { createdAt: "desc" },
    });
    const result = await syncPayosIntent(intent);
    return result.status === "NONE" ? { status: topup.status } : result;
}

/**
 * Đối soát một PayosIntent với payOS (chỉ finalize khi payOS báo PAID + đúng số tiền).
 */
async function syncPayosIntent(intent) {
    if (!intent) return { status: "NONE" };
    if (intent.status === "PAID") return { status: "PAID" };

    const payos = getClient();
    let link;
    try {
        link = await payos.paymentRequests.get(intent.orderCode);
    } catch {
        return { status: intent.status };
    }
    const isPaid = link?.status === "PAID" && Number(link.amountPaid || link.amount) === Number(intent.amount);
    if (isPaid) {
        await applyPaidPayosIntent(intent, { transactionId: link.transactions?.[0]?.reference || `PAYOS-${intent.orderCode}` });
        return { status: "PAID" };
    }
    if (link?.status === "CANCELLED") {
        await prisma.payosIntent.updateMany({ where: { id: intent.id, status: "PENDING" }, data: { status: "CANCELLED" } });
        return { status: "CANCELLED" };
    }
    return { status: intent.status };
}

module.exports = {
    createPayosCheckout,
    createPayosTopup,
    handlePayosWebhook,
    syncPayosOrder,
    syncPayosTopup,
    applyPaidPayosIntent,
};
