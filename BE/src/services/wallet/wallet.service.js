const prisma = require("../../config/prisma");
const { resolvePageSize } = require("../../shared/pageSize");
const { roundVnd } = require("../../utils/money");
const { generateCode } = require("../../utils/codeGenerator");
const {
    BadRequestException,
    ConflictException,
    NotFoundException,
    ForbiddenException,
} = require("../../exceptions");

const MIN_WITHDRAW_AMOUNT = 50_000;
const MAX_WITHDRAW_AMOUNT = 500_000_000;
const MIN_TOPUP_AMOUNT = 10_000;
const MAX_TOPUP_AMOUNT = 500_000_000;
const TOPUP_TTL_MS = 15 * 60 * 1000;

const generateWithdrawCode = (now) => generateCode("WD", now);

/**
 * Lấy (hoặc tạo) ví của một người dùng.
 * Dùng upsert trên userId @unique nên an toàn khi gọi song song.
 */
async function ensureWallet(userId, tx = prisma) {
    if (typeof userId !== "string" || !userId) {
        throw new BadRequestException("ID người dùng không hợp lệ");
    }

    const existing = await tx.wallet.findUnique({ where: { userId } });
    if (existing) return existing;

    return tx.wallet.upsert({
        where: { userId },
        update: {},
        create: { userId, ownerType: "USER", balance: 0, frozenBalance: 0 },
    });
}

/**
 * Lấy (hoặc tạo) ví hệ thống PLATFORM - chủ sở hữu là Admin.
 */
async function ensurePlatformWallet(tx = prisma) {
    const existing = await tx.wallet.findFirst({ where: { ownerType: "PLATFORM" } });
    if (existing) return existing;

    return tx.wallet.create({
        data: { userId: null, ownerType: "PLATFORM", balance: 0, frozenBalance: 0 },
    });
}

/**
 * Ghi CÓ vào ví trong một transaction hiện có.
 *
 * @param {object} tx     Prisma transaction client
 * @param {object} params
 * @param {string} params.userId        Người nhận tiền (hoặc null nếu ví hệ thống)
 * @param {boolean} [params.platform]   true -> ghi vào ví PLATFORM
 * @param {number} params.amount        Số tiền (nguyên dương)
 * @param {string} params.type         Loại giao dịch (WalletTransactionType)
 * @param {string} [params.description]
 * @param {string} [params.referenceType]
 * @param {string} [params.referenceId]
 * @param {string} [params.idempotencyKey] Nếu đã tồn tại thì bỏ qua (idempotent)
 */
async function creditWallet(tx, {
    userId = null,
    platform = false,
    amount,
    type,
    description = null,
    referenceType = null,
    referenceId = null,
    eventId = null,
    eventName = null,
    orderCode = null,
    idempotencyKey = null,
}) {
    const value = roundVnd(amount);
    if (!Number.isSafeInteger(value) || value <= 0) {
        throw new BadRequestException("Số tiền cộng vào ví không hợp lệ");
    }

    // Chống ghi trùng: cùng một nguồn tiền chỉ ghi có một lần.
    if (idempotencyKey) {
        const existed = await tx.walletTransaction.findUnique({
            where: { idempotencyKey },
        });
        if (existed) return existed;
    }

    const wallet = platform
        ? await ensurePlatformWallet(tx)
        : await ensureWallet(userId, tx);

    const updated = await tx.wallet.update({
        where: { id: wallet.id },
        data: {
            balance: { increment: value },
            totalEarned: { increment: value },
        },
    });

    return tx.walletTransaction.create({
        data: {
            walletId: wallet.id,
            type,
            status: "COMPLETED",
            amount: value,
            balanceAfter: updated.balance,
            description,
            referenceType,
            referenceId,
            eventId,
            eventName,
            orderCode,
            idempotencyKey,
        },
    });
}

/**
 * Ghi NỢ (trừ) khỏi ví trong transaction hiện có.
 * Dùng updateMany kèm điều kiện `balance >= amount` để không bao giờ âm
 * (atomic compare-and-set, tránh race condition khi rút tiền song song).
 */
async function debitWallet(tx, {
    userId = null,
    platform = false,
    amount,
    type,
    description = null,
    referenceType = null,
    referenceId = null,
    eventId = null,
    eventName = null,
    orderCode = null,
    idempotencyKey = null,
    // Cho phép số dư âm: dùng khi ĐẢO giao dịch (hoàn tiền đơn hàng) mà ví đã bị rút.
    // Khoản âm này là công nợ, sẽ được bù bằng doanh thu tiếp theo.
    allowNegative = false,
}) {
    const value = roundVnd(amount);
    if (!Number.isSafeInteger(value) || value <= 0) {
        throw new BadRequestException("Số tiền trừ khỏi ví không hợp lệ");
    }

    if (idempotencyKey) {
        const existed = await tx.walletTransaction.findUnique({
            where: { idempotencyKey },
        });
        if (existed) return existed;
    }

    const wallet = platform
        ? await ensurePlatformWallet(tx)
        : await ensureWallet(userId, tx);

    if (allowNegative) {
        await tx.wallet.update({
            where: { id: wallet.id },
            data: { balance: { decrement: value } },
        });
    } else {
        const changed = await tx.wallet.updateMany({
            where: { id: wallet.id, balance: { gte: value } },
            data: { balance: { decrement: value } },
        });

        if (!changed.count) {
            throw new ConflictException("Số dư ví không đủ để thực hiện giao dịch");
        }
    }

    const fresh = await tx.wallet.findUnique({ where: { id: wallet.id } });

    return tx.walletTransaction.create({
        data: {
            walletId: wallet.id,
            type,
            status: "COMPLETED",
            amount: -value,
            balanceAfter: fresh.balance,
            description,
            referenceType,
            referenceId,
            eventId,
            eventName,
            orderCode,
            idempotencyKey,
        },
    });
}

/**
 * Ghi có phí sàn vào ví hệ thống (dùng bên trong Transaction của IPN).
 * Không bao giờ throw ra ngoài luồng thanh toán - lỗi ví chỉ log lại.
 * (Bản thân hàm vẫn throw, caller ở payment.service bắt lỗi.)
 */
async function creditPlatformFee(tx, { amount, referenceType, referenceId, description }) {
    return creditWallet(tx, {
        platform: true,
        amount,
        type: "PLATFORM_FEE",
        description,
        referenceType,
        referenceId,
        idempotencyKey: referenceType && referenceId
            ? `PLATFORM_FEE:${referenceType}:${referenceId}`
            : null,
    });
}

// ==================== NẠP TIỀN VÀO VÍ ====================

const generateTopupReference = (now) => generateCode("NPT", now);

const { TOPUP_PROVIDER_LABELS } = require("../../shared/constants");

/**
 * Tạo lượt nạp tiền vào ví (chờ thanh toán qua cổng).
 * Trả về thông tin lượt nạp để controller dựng form thanh toán hoặc link cổng tương ứng.
 */
async function createTopup(userId, amount, { provider = "SEPAY", role } = {}) {
    if (role && role !== "USER") {
        throw new ForbiddenException("Chỉ khách hàng mới có thể nạp tiền vào ví");
    }
    const value = roundVnd(amount);
    if (!Number.isSafeInteger(value) || value < MIN_TOPUP_AMOUNT) {
        throw new BadRequestException(
            `Số tiền nạp tối thiểu là ${MIN_TOPUP_AMOUNT.toLocaleString("vi-VN")} đ`
        );
    }
    if (value > MAX_TOPUP_AMOUNT) {
        throw new BadRequestException("Số tiền nạp vượt quá hạn mức cho phép");
    }

    //  công tắc bật/tắt cổng thanh toán trong System Setting của Admin.
    const normalizedProvider = String(provider || "SEPAY").toUpperCase();
    const adminSystem = require("../admin/adminSystem.service");
    const paymentSetting = await adminSystem.getSetting("payment");
    if (paymentSetting?.providers?.[normalizedProvider]?.enabled !== true) {
        const label = TOPUP_PROVIDER_LABELS[normalizedProvider] || normalizedProvider;
        throw new ConflictException(`Cổng thanh toán ${label} hiện đã bị tạm khoá`);
    }

    const wallet = await ensureWallet(userId);
    const topup = await prisma.walletTopup.create({
        data: {
            reference: generateTopupReference(),
            walletId: wallet.id,
            userId,
            amount: value,
            status: "PENDING",
            expiresAt: new Date(Date.now() + TOPUP_TTL_MS),
        },
    });
    return topup;
}

/**
 * Khi IPN xác nhận đã thanh toán: cộng tiền vào ví đúng một lần.
 * Idempotent theo mã tham chiếu của lượt nạp.
 *
 * Cho phép "cứu" cả lượt nạp đã quá hạn (EXPIRED): tiền thực tế đã được trừ ở
 * cổng thanh toán, nên không được để khách mất tiền chỉ vì hết thời gian giữ.
 */
async function completeTopup(tx, { topup, transactionId }) {
    const now = new Date();
    const claimed = await tx.walletTopup.updateMany({
        where: { id: topup.id, status: { in: ["PENDING", "EXPIRED"] } },
        data: { status: "PAID", transactionId, paidAt: now },
    });
    if (!claimed.count) return null;

    return creditWallet(tx, {
        userId: topup.userId,
        amount: topup.amount,
        type: "WALLET_TOPUP",
        description: `Nạp tiền vào ví ${topup.reference}`,
        referenceType: "WALLET_TOPUP",
        referenceId: topup.id,
        idempotencyKey: `WALLET_TOPUP:${topup.id}`,
    });
}

/**
 * Người dùng xem trạng thái một lượt nạp của chính mình (để theo dõi trên FE).
 */
async function getTopup(userId, reference) {
    if (typeof reference !== "string" || !reference.trim()) {
        throw new BadRequestException("Mã lượt nạp không hợp lệ");
    }
    const topup = await prisma.walletTopup.findFirst({ where: { reference, userId } });
    if (!topup) throw new NotFoundException("Không tìm thấy lượt nạp tiền");
    return { id: topup.id, reference: topup.reference, amount: topup.amount, status: topup.status, expiresAt: topup.expiresAt, paidAt: topup.paidAt };
}

/**
 * Đối soát một lượt nạp với cổng thanh toán (dùng khi quay về từ cổng mà IPN
 * chưa tới). Trả về trạng thái mới nhất của lượt nạp.
 */
async function syncTopup(userId, reference) {
    if (typeof reference !== "string" || !reference.trim()) {
        throw new BadRequestException("Mã lượt nạp không hợp lệ");
    }
    const topup = await prisma.walletTopup.findFirst({ where: { reference, userId } });
    if (!topup) throw new NotFoundException("Không tìm thấy lượt nạp tiền");
    if (topup.status === "PAID") return topup;

    // payment.service tự xử lý đúng loại đơn (vé, bán lại, nạp ví) theo mã.
    const paymentService = require("../payment/payment.service");
    await paymentService.syncOrderWithSePay(reference);

    const fresh = await prisma.walletTopup.findUnique({ where: { id: topup.id } });
    return fresh || topup;
}

/**
 * Đánh dấu lượt nạp hết hạn/huỷ nếu chưa thanh toán.
 */
async function expireTopup(reference, status = "EXPIRED") {
    await prisma.walletTopup.updateMany({
        where: { reference, status: "PENDING" },
        data: { status },
    });
}

// ==================== ĐỌC VÍ ====================

/**
 * Bổ sung tên sự kiện / mã đơn cho bút toán doanh thu (EVENT_REVENUE).
 * Bản ghi cũ chỉ có referenceId là ObjectId của Order nên phải tra ngược
 * Order -> OrderItem -> TicketType -> Event để hiển thị tên sự kiện rõ ràng.
 */
async function attachEventInfoToTransactions(transactions) {
    const revenueTxs = (transactions || []).filter((tx) => tx.type === "EVENT_REVENUE");
    if (!revenueTxs.length) return transactions;

    const orderIds = revenueTxs
        .filter((tx) => tx.referenceType === "ORDER" && tx.referenceId && (!tx.eventName || !tx.orderCode))
        .map((tx) => tx.referenceId);
    const eventIds = revenueTxs
        .filter((tx) => tx.eventId && !tx.eventName)
        .map((tx) => tx.eventId);

    const [orders, events] = await Promise.all([
        orderIds.length
            ? prisma.order.findMany({
                where: { id: { in: orderIds } },
                select: {
                    id: true,
                    orderCode: true,
                    orderItems: {
                        take: 1,
                        select: {
                            ticketType: {
                                select: { event: { select: { id: true, name: true } } },
                            },
                        },
                    },
                },
            })
            : [],
        eventIds.length
            ? prisma.event.findMany({
                where: { id: { in: eventIds } },
                select: { id: true, name: true },
            })
            : [],
    ]);

    const orderMap = new Map(orders.map((order) => [order.id, order]));
    const eventMap = new Map(events.map((event) => [event.id, event]));

    return transactions.map((tx) => {
        if (tx.type !== "EVENT_REVENUE") return tx;
        const order = tx.referenceType === "ORDER" && tx.referenceId
            ? orderMap.get(tx.referenceId)
            : null;
        const orderEvent = order?.orderItems?.[0]?.ticketType?.event || null;
        const eventId = tx.eventId || orderEvent?.id || null;        const eventName =
            tx.eventName ||
            orderEvent?.name ||
            (eventId ? eventMap.get(eventId)?.name : null) ||
            null;
        const orderCode = tx.orderCode || order?.orderCode || null;

        if (!eventId && !eventName && !orderCode) return tx;
        return {
            ...tx,
            ...(eventId ? { eventId } : {}),
            ...(eventName ? { eventName } : {}),
            ...(orderCode ? { orderCode } : {}),
        };
    });
}

/**
 * @param {boolean} [platform] - true: xem ví hệ thống (dùng cho Admin)
 */
// Chỉ các loại giao dịch thực tế phát sinh cho từng vai trò.
// ORGANIZER chỉ nhận EVENT_REVENUE (doanh thu bán vé ban đầu) và rút tiền;
// giao dịch bán lại (RESALE_SALE) thuộc Seller/Buyer, không bao giờ hiện ở ví Organizer.
const ORGANIZER_ALLOWED_TX_TYPES = ["EVENT_REVENUE", "WITHDRAW", "WITHDRAW_REFUND"];

/**
 * Lọc loại giao dịch theo vai trò: chặn cả ở API để FE không thể query
 * các loại giao dịch không thuộc ví của vai trò đó.
 */
function normalizeWalletTxType(type, roleName) {
    if (typeof type !== "string" || !type.trim() || type.trim() === "all") return null;
    const requested = type.trim();
    if (roleName === "ORGANIZER" && !ORGANIZER_ALLOWED_TX_TYPES.includes(requested)) {
        return "FORBIDDEN";
    }
    return requested;
}

async function getWalletOverview(userId, { page = 1, pageSize: requestedPageSize, platform = false, type, role } = {}) {
    const wallet = platform ? await ensurePlatformWallet() : await ensureWallet(userId);
    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = await resolvePageSize(requestedPageSize);

    // Cổng thanh toán đang bật (theo System Setting) để FE ẩn/hiện lựa chọn.
    const adminSystem = require("../admin/adminSystem.service");
    const paymentSetting = await adminSystem.getSetting("payment");
    const paymentOptions = {
        sepay: paymentSetting?.providers?.SEPAY?.enabled === true,
    };

    const normalizedType = normalizeWalletTxType(type, role);
    if (normalizedType === "FORBIDDEN") {
        throw new ForbiddenException("Ban tổ chức không có quyền xem loại giao dịch này");
    }
    const roleTxFilter = role === "ORGANIZER"
        ? { type: { in: ORGANIZER_ALLOWED_TX_TYPES } }
        : {};
    const where = {
        walletId: wallet.id,
        ...roleTxFilter,
        OR: [
            { amount: { not: 0 } },
            { type: "WITHDRAW", status: "PENDING" },
        ],
    };
    if (normalizedType) where.type = normalizedType;
    const [rawTransactions, total] = await Promise.all([
        prisma.walletTransaction.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (currentPage - 1) * pageSize,
            take: pageSize,
        }),
        prisma.walletTransaction.count({ where }),
    ]);

    // Bổ sung số tiền và trạng thái yêu cầu rút cho các giao dịch WITHDRAW đang chờ duyệt/chi trả (amount = 0).
    const pendingWithdrawIds = rawTransactions
        .filter((tx) => tx.type === "WITHDRAW" && tx.referenceType === "WITHDRAW_REQUEST" && tx.referenceId)
        .map((tx) => tx.referenceId);
    const withdrawMap = new Map();
    if (pendingWithdrawIds.length) {
        const withdrawRows = await prisma.withdrawRequest.findMany({
            where: { id: { in: pendingWithdrawIds } },
            select: { id: true, amount: true, status: true, requestCode: true },
        });
        withdrawRows.forEach((row) => withdrawMap.set(row.id, row));
    }
    const transactions = rawTransactions.map((tx) => {
        const req = tx.referenceId ? withdrawMap.get(tx.referenceId) : null;
        if (!req) return tx;
        return {
            ...tx,
            withdrawStatus: req.status,
            withdrawAmount: req.amount,
            requestCode: req.requestCode,
        };
    });

    const enrichedTransactions = await attachEventInfoToTransactions(transactions);

    return {
        wallet: {
            id: wallet.id,
            balance: wallet.balance,
            frozenBalance: wallet.frozenBalance,
            availableBalance: Math.max(0, wallet.balance - wallet.frozenBalance),
            totalEarned: wallet.totalEarned,
            totalWithdrawn: wallet.totalWithdrawn,
            platform: wallet.ownerType === "PLATFORM",
        },
        paymentOptions,
        transactions: enrichedTransactions,
        pagination: {
            currentPage,
            pageSize,
            totalItems: total,
            totalPages: Math.ceil(total / pageSize),
        },
    };
}

// ==================== ADMIN TRA CỨU ====================

/**
 * Admin tra cứu lịch sử giao dịch ví toàn hệ thống (chỉ đọc).
 * Lọc theo ví/loại giao dịch/trạng thái/thời gian; không sửa số dư.
 */
async function listWalletTransactions({
    walletId,
    userId,
    type,
    status,
    fromDate,
    toDate,
    page = 1,
    pageSize: requestedPageSize,
} = {}) {
    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = await resolvePageSize(requestedPageSize);

    const where = {};
    // Admin chỉ giám sát tiền của hệ thống: ví PLATFORM (phí sàn) và ví Ban tổ chức.
    // Ví cá nhân của khách hàng (USER) là tiền riêng của họ - nạp/rút/hoàn tiền -
    // không liên quan tới doanh thu hay tiền của hệ thống nên bị loại khỏi đây.
    if (walletId && String(walletId).trim()) where.walletId = String(walletId).trim();
    if (userId && String(userId).trim()) where.wallet = { userId: String(userId).trim() };
    else where.wallet = { OR: [{ ownerType: "PLATFORM" }, { user: { role: { roleName: "ORGANIZER" } } }] };
    if (type && type !== "all") where.type = type;
    if (status && status !== "all") where.status = status;
    if (fromDate || toDate) {
        where.createdAt = {};
        if (fromDate) where.createdAt.gte = new Date(fromDate);
        if (toDate) where.createdAt.lte = new Date(`${String(toDate).slice(0, 10)}T23:59:59.999`);
    }

    const [transactions, total, totalsByType] = await Promise.all([
        prisma.walletTransaction.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (currentPage - 1) * pageSize,
            take: pageSize,
            include: {
                wallet: {
                    select: {
                        id: true,
                        ownerType: true,
                        balance: true,
                        user: {
                            select: {
                                id: true,
                                email: true,
                                profile: { select: { fullName: true } },
                                role: { select: { roleName: true } },
                            },
                        },
                    },
                },
            },
        }),
        prisma.walletTransaction.count({ where }),
        prisma.walletTransaction.groupBy({
            by: ["type"],
            where,
            _sum: { amount: true },
            _count: { _all: true },
        }),
    ]);

    return {
        transactions: await attachEventInfoToTransactions(transactions),
        totalsByType: totalsByType.map((group) => ({
            type: group.type,
            count: group._count?._all || 0,
            amount: group._sum?.amount || 0,
        })),
        pagination: {
            currentPage,
            pageSize,
            totalItems: total,
            totalPages: Math.ceil(total / pageSize),
        },
    };
}

async function listWithdrawRequests(userId, { page = 1, status } = {}) {
    // Luồng rút tiền nằm ở wallet/withdrawal.service.js (máy trạng thái giữ/hoàn tiền).
    return require("./withdrawal.service").listWithdrawRequests(userId, { page, status });
}

// ==================== ADMIN ĐỐI SOÁT ====================

/**
 * Admin xem danh sách lượt nạp tiền (tra cứu theo trạng thái / mã tham chiếu).
 */
async function listAllTopups({ status, keyword, page = 1, pageSize: requestedPageSize } = {}) {
    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = await resolvePageSize(requestedPageSize);

    const where = {};
    // Lượt nạp ví của khách hàng (USER) là tiền riêng của họ, không phải doanh thu
    // hay tiền của hệ thống -> chỉ giám sát lượt nạp của Ban tổ chức / Admin.
    where.user = { role: { roleName: { in: ["ORGANIZER", "ADMIN"] } } };
    if (status && status !== "all") where.status = status;
    if (keyword && typeof keyword === "string" && keyword.trim()) {
        const term = keyword.trim();
        where.OR = [
            { reference: { contains: term, mode: "insensitive" } },
            { transactionId: { contains: term, mode: "insensitive" } },
        ];
    }

    const [topups, total] = await Promise.all([
        prisma.walletTopup.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (currentPage - 1) * pageSize,
            take: pageSize,
            include: {
                user: { select: { id: true, email: true, profile: { select: { fullName: true } } } },
            },
        }),
        prisma.walletTopup.count({ where }),
    ]);

    return {
        topups,
        pagination: {
            currentPage,
            pageSize,
            totalItems: total,
            totalPages: Math.ceil(total / pageSize),
        },
    };
}

// ==================== THỐNG KÊ ====================
async function getAdminWalletSummary() {
    const platform = await ensurePlatformWallet();
    const activeStatuses = ["PENDING", "PROCESSING", "APPROVED"];
    // Chỉ tính yêu cầu của Ban tổ chức / Admin, khớp với danh sách ở trang admin
    // (yêu cầu rút của khách hàng USER được xử lý tự động, không cần theo dõi).
    const scope = { user: { role: { roleName: { in: ["ORGANIZER", "ADMIN"] } } } };
    const [pendingCount, heldAgg] = await Promise.all([
        prisma.withdrawRequest.count({
            where: { ...scope, status: { in: activeStatuses } },
        }),
        prisma.withdrawRequest.aggregate({
            where: { ...scope, status: { in: activeStatuses } },
            _sum: { amount: true },
        }),
    ]);

    return {
        platformWallet: {
            id: platform.id,
            balance: platform.balance,
            totalEarned: platform.totalEarned,
        },
        withdraw: {
            pendingCount,
            heldAmount: heldAgg._sum.amount || 0,
        },
    };
}

module.exports = {
    MIN_WITHDRAW_AMOUNT,
    MAX_WITHDRAW_AMOUNT,
    MIN_TOPUP_AMOUNT,
    MAX_TOPUP_AMOUNT,
    ensureWallet,
    ensurePlatformWallet,
    creditWallet,
    debitWallet,
    creditPlatformFee,
    createTopup,
    completeTopup,
    getTopup,
    syncTopup,
    expireTopup,
    getWalletOverview,
    listWalletTransactions,
    listWithdrawRequests,
    listAllTopups,
    getAdminWalletSummary,
};
