/**
 * Wallet Service - Ví điện tử dùng chung.
 *
 * Thiết kế:
 *  - Mỗi người dùng (USER / ORGANIZER / ADMIN) có đúng một ví; hệ thống còn
 *    một ví đặc biệt PLATFORM để giữ doanh thu phí sàn của Admin.
 *  - Số dư được cập nhật bằng các thao tác "compare-and-set" trong cùng một
 *    transaction với sổ cái (WalletTransaction), nên không bao giờ âm và
 *    không bị ghi trùng (idempotencyKey).
 *  - Mọi lần ghi có/ghi nợ đều ghi một dòng sổ cái bất biến để đối soát.
 */

const prisma = require("../../config/prisma");
const { resolvePageSize } = require("../../shared/pageSize");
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

function generateWithdrawCode(now = new Date()) {
    const stamp = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
    ].join("");
    const random = Math.random().toString(36).slice(2, 8).toUpperCase();
    return `WD-${stamp}-${random}`;
}

function roundVnd(value) {
    return Math.round(Number(value) || 0);
}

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
    idempotencyKey = null,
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

    const changed = await tx.wallet.updateMany({
        where: { id: wallet.id, balance: { gte: value } },
        data: { balance: { decrement: value } },
    });

    if (!changed.count) {
        throw new ConflictException("Số dư ví không đủ để thực hiện giao dịch");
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

function generateTopupReference(now = new Date()) {
    const stamp = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
    ].join("");
    const random = Math.random().toString(36).slice(2, 8).toUpperCase();
    // Mã đơn thanh toán gửi cổng SePay; không trùng với orderCode vé (VTK-...) hay mã bán lại.
    return `NPT-${stamp}-${random}`;
}

/**
 * Tạo lượt nạp tiền vào ví (chờ thanh toán qua cổng).
 * Trả về thông tin lượt nạp để controller dựng form thanh toán SePay.
 */
async function createTopup(userId, amount) {
    const value = roundVnd(amount);
    if (!Number.isSafeInteger(value) || value < MIN_TOPUP_AMOUNT) {
        throw new BadRequestException(
            `Số tiền nạp tối thiểu là ${MIN_TOPUP_AMOUNT.toLocaleString("vi-VN")} đ`
        );
    }
    if (value > MAX_TOPUP_AMOUNT) {
        throw new BadRequestException("Số tiền nạp vượt quá hạn mức cho phép");
    }

    // Tôn trọng công tắc bật/tắt SePay trong System Setting của Admin.
    const adminSystem = require("../admin/adminSystem.service");
    const paymentSetting = await adminSystem.getSetting("payment");
    if (paymentSetting?.providers?.SEPAY?.enabled !== true) {
        throw new ConflictException("Cổng thanh toán SePay hiện đã bị tạm khoá");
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
 * @param {boolean} [platform] - true: xem ví hệ thống (dùng cho Admin)
 */
async function getWalletOverview(userId, { page = 1, platform = false, type } = {}) {
    const wallet = platform ? await ensurePlatformWallet() : await ensureWallet(userId);
    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = await resolvePageSize();

    // Cổng thanh toán đang bật (theo System Setting) để FE ẩn/hiện lựa chọn.
    const adminSystem = require("../admin/adminSystem.service");
    const paymentSetting = await adminSystem.getSetting("payment");
    const paymentOptions = {
        sepay: paymentSetting?.providers?.SEPAY?.enabled === true,
        payos: paymentSetting?.providers?.PAYOS?.enabled === true,
    };

    const where = { walletId: wallet.id };
    if (typeof type === "string" && type.trim() && type !== "all") where.type = type.trim();

    const [transactions, total] = await Promise.all([
        prisma.walletTransaction.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (currentPage - 1) * pageSize,
            take: pageSize,
        }),
        prisma.walletTransaction.count({ where }),
    ]);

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
        transactions,
        pagination: {
            currentPage,
            pageSize,
            totalItems: total,
            totalPages: Math.ceil(total / pageSize),
        },
    };
}

async function listWithdrawRequests(userId, { page = 1 } = {}) {
    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = await resolvePageSize();

    const [requests, total] = await Promise.all([
        prisma.withdrawRequest.findMany({
            where: { userId },
            orderBy: { createdAt: "desc" },
            skip: (currentPage - 1) * pageSize,
            take: pageSize,
        }),
        prisma.withdrawRequest.count({ where: { userId } }),
    ]);

    return {
        requests,
        pagination: {
            currentPage,
            pageSize,
            totalItems: total,
            totalPages: Math.ceil(total / pageSize),
        },
    };
}

// ==================== YÊU CẦU RÚT TIỀN ====================

/**
 * Người dùng rút tiền: chỉ cần nhập thông tin tài khoản nhận.
 * Tiền được trừ khỏi ví ngay (không chờ Admin duyệt); yêu cầu ghi nhận PAID
 * để Admin vẫn có thể đối chiếu/sao kê và chuyển khoản thực tế.
 */
async function requestWithdraw(userId, { amount, bankName, bankAccountNumber, bankAccountName, platform = false }) {
    const value = roundVnd(amount);

    if (!Number.isSafeInteger(value) || value < MIN_WITHDRAW_AMOUNT) {
        throw new BadRequestException(
            `Số tiền rút tối thiểu là ${MIN_WITHDRAW_AMOUNT.toLocaleString("vi-VN")} đ`
        );
    }
    if (value > MAX_WITHDRAW_AMOUNT) {
        throw new BadRequestException("Số tiền rút vượt quá hạn mức cho phép");
    }
    for (const [field, label] of [
        [bankName, "Tên ngân hàng"],
        [bankAccountNumber, "Số tài khoản"],
        [bankAccountName, "Tên chủ tài khoản"],
    ]) {
        if (typeof field !== "string" || !field.trim()) {
            throw new BadRequestException(`Vui lòng nhập ${label.toLowerCase()}`);
        }
    }

    // Khách hàng (USER) chỉ dùng ví để nạp/thanh toán, không được rút tiền.
    if (!platform) {
        const owner = await prisma.user.findUnique({
            where: { id: userId },
            select: { role: { select: { roleName: true } } },
        });
        if (!owner) throw new NotFoundException("Không tìm thấy người dùng");
        if (owner.role?.roleName === "USER") {
            throw new ForbiddenException("Khách hàng không có chức năng rút tiền");
        }
    }

    return prisma.$transaction(async (tx) => {
        // Admin rút từ ví hệ thống (ví nhận phí sàn), các vai trò khác rút từ ví cá nhân.
        const wallet = platform ? await ensurePlatformWallet(tx) : await ensureWallet(userId, tx);
        const available = wallet.balance - wallet.frozenBalance;

        if (available < value) {
            throw new ConflictException("Số dư khả dụng không đủ để rút");
        }

        // Trừ tiền ngay, dùng compare-and-set để tránh rút vượt.
        const deducted = await tx.wallet.updateMany({
            where: {
                id: wallet.id,
                balance: { gte: value },
            },
            data: {
                balance: { decrement: value },
                totalWithdrawn: { increment: value },
            },
        });
        if (!deducted.count) {
            throw new ConflictException("Ví vừa có giao dịch khác, vui lòng thử lại");
        }

        const now = new Date();
        const request = await tx.withdrawRequest.create({
            data: {
                requestCode: generateWithdrawCode(),
                walletId: wallet.id,
                userId,
                amount: value,
                status: "PAID",
                processedAt: now,
                bankName: bankName.trim(),
                bankAccountNumber: bankAccountNumber.trim(),
                bankAccountName: bankAccountName.trim().toUpperCase(),
            },
        });

        await tx.walletTransaction.create({
            data: {
                walletId: wallet.id,
                type: "WITHDRAW",
                status: "COMPLETED",
                amount: -value,
                description: `Rút tiền ${request.requestCode} về ${request.bankName} - ${request.bankAccountNumber}`,
                referenceType: "WITHDRAW_REQUEST",
                referenceId: request.id,
                idempotencyKey: `WITHDRAW_PAID:${request.id}`,
            },
        });

        return request;
    }).catch((error) => {
        if (error?.code === "P2034") {
            throw new ConflictException("Ví đang được xử lý, vui lòng thử lại");
        }
        throw error;
    });
}

/**
 * Người dùng tự huỷ yêu cầu rút đang chờ duyệt.
 */
async function cancelWithdraw(userId, requestId) {
    return prisma.$transaction(async (tx) => {
        const request = await tx.withdrawRequest.findFirst({
            where: { id: requestId, userId },
        });
        if (!request) throw new NotFoundException("Không tìm thấy yêu cầu rút tiền");

        const changed = await tx.withdrawRequest.updateMany({
            where: { id: requestId, status: "PENDING" },
            data: { status: "CANCELLED", processedAt: new Date() },
        });
        if (!changed.count) {
            throw new ConflictException("Yêu cầu rút tiền đã được xử lý, không thể huỷ");
        }

        await tx.wallet.update({
            where: { id: request.walletId },
            data: { frozenBalance: { decrement: request.amount } },
        });

        await tx.walletTransaction.updateMany({
            where: { idempotencyKey: `WITHDRAW_HOLD:${request.id}` },
            data: { status: "REVERSED", description: `Huỷ yêu cầu rút ${request.requestCode}` },
        });

        return { id: request.id, status: "CANCELLED" };
    });
}

// ==================== ADMIN XỬ LÝ ====================

async function listAllWithdrawRequests({ status, keyword, page = 1 } = {}) {
    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = await resolvePageSize();

    const where = {};
    if (status && status !== "all") where.status = status;
    if (keyword && typeof keyword === "string" && keyword.trim()) {
        where.OR = [
            { requestCode: { contains: keyword.trim(), mode: "insensitive" } },
            { bankAccountNumber: { contains: keyword.trim(), mode: "insensitive" } },
            { bankAccountName: { contains: keyword.trim(), mode: "insensitive" } },
        ];
    }

    const [requests, total] = await Promise.all([
        prisma.withdrawRequest.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (currentPage - 1) * pageSize,
            take: pageSize,
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        profile: { select: { fullName: true, phone: true } },
                        role: { select: { roleName: true } },
                    },
                },
            },
        }),
        prisma.withdrawRequest.count({ where }),
    ]);

    return {
        requests,
        pagination: {
            currentPage,
            pageSize,
            totalItems: total,
            totalPages: Math.ceil(total / pageSize),
        },
    };
}

/**
 * Admin duyệt yêu cầu rút (chờ xử lý -> đã duyệt).
 */
async function approveWithdraw(adminId, requestId, note = null) {
    const changed = await prisma.withdrawRequest.updateMany({
        where: { id: requestId, status: "PENDING" },
        data: { status: "APPROVED", processedBy: adminId, processedAt: new Date(), note },
    });
    if (!changed.count) throw new ConflictException("Yêu cầu không ở trạng thái chờ duyệt");
    return prisma.withdrawRequest.findUnique({ where: { id: requestId } });
}

/**
 * Admin xác nhận ĐÃ chuyển khoản -> trừ số dư và số tiền giữ của ví.
 */
async function markWithdrawPaid(adminId, requestId, { transferRef = null, note = null } = {}) {
    return prisma.$transaction(async (tx) => {
        const request = await tx.withdrawRequest.findUnique({ where: { id: requestId } });
        if (!request) throw new NotFoundException("Không tìm thấy yêu cầu rút tiền");

        const changed = await tx.withdrawRequest.updateMany({
            where: { id: requestId, status: { in: ["PENDING", "APPROVED"] } },
            data: {
                status: "PAID",
                processedBy: adminId,
                processedAt: new Date(),
                transferRef,
                ...(note ? { note } : {}),
            },
        });
        if (!changed.count) throw new ConflictException("Yêu cầu đã được xử lý trước đó");

        const walletUpdated = await tx.wallet.updateMany({
            where: { id: request.walletId, frozenBalance: { gte: request.amount }, balance: { gte: request.amount } },
            data: {
                balance: { decrement: request.amount },
                frozenBalance: { decrement: request.amount },
                totalWithdrawn: { increment: request.amount },
            },
        });
        if (!walletUpdated.count) {
            throw new ConflictException("Số dư ví không khớp với yêu cầu rút");
        }

        await tx.walletTransaction.updateMany({
            where: { idempotencyKey: `WITHDRAW_HOLD:${request.id}` },
            data: {
                status: "COMPLETED",
                description: `Rút tiền ${request.requestCode} về ${request.bankName} - ${request.bankAccountNumber}`,
            },
        });

        return tx.withdrawRequest.findUnique({ where: { id: requestId } });
    });
}

/**
 * Admin từ chối yêu cầu rút -> hoàn tiền đang giữ về ví.
 */
async function rejectWithdraw(adminId, requestId, reason) {
    if (typeof reason !== "string" || !reason.trim()) {
        throw new BadRequestException("Vui lòng nhập lý do từ chối");
    }

    return prisma.$transaction(async (tx) => {
        const request = await tx.withdrawRequest.findUnique({ where: { id: requestId } });
        if (!request) throw new NotFoundException("Không tìm thấy yêu cầu rút tiền");

        const changed = await tx.withdrawRequest.updateMany({
            where: { id: requestId, status: { in: ["PENDING", "APPROVED"] } },
            data: {
                status: "REJECTED",
                processedBy: adminId,
                processedAt: new Date(),
                note: reason.trim(),
            },
        });
        if (!changed.count) throw new ConflictException("Yêu cầu đã được xử lý trước đó");

        await tx.wallet.update({
            where: { id: request.walletId },
            data: { frozenBalance: { decrement: request.amount } },
        });

        await tx.walletTransaction.updateMany({
            where: { idempotencyKey: `WITHDRAW_HOLD:${request.id}` },
            data: { status: "REVERSED", description: `Từ chối yêu cầu rút ${request.requestCode}: ${reason.trim()}` },
        });

        return tx.withdrawRequest.findUnique({ where: { id: requestId } });
    });
}

// ==================== ADMIN ĐỐI SOÁT ====================

/**
 * Admin xem danh sách lượt nạp tiền (tra cứu theo trạng thái / mã tham chiếu).
 */
async function listAllTopups({ status, keyword, page = 1 } = {}) {
    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = await resolvePageSize();

    const where = {};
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

/**
 * Admin điều chỉnh số dư ví thủ công. KHÔNG sửa balance trực tiếp: luôn tạo
 * một WalletTransaction loại ADJUSTMENT để có dấu vết kiểm toán.
 * amount > 0: cộng; amount < 0: trừ (không cho âm số dư).
 */
async function adjustBalance(adminId, { userId, amount, reason }) {
    if (typeof reason !== "string" || !reason.trim()) {
        throw new BadRequestException("Vui lòng nhập lý do điều chỉnh");
    }
    const value = roundVnd(amount);
    if (!Number.isSafeInteger(value) || value === 0) {
        throw new BadRequestException("Số tiền điều chỉnh không hợp lệ");
    }

    return prisma.$transaction(async (tx) => {
        const description = `Điều chỉnh thủ công bởi admin ${adminId}: ${reason.trim()}`;
        if (value > 0) {
            return creditWallet(tx, {
                userId,
                amount: value,
                type: "ADJUSTMENT",
                description,
                referenceType: "ADMIN_ADJUSTMENT",
            });
        }
        return debitWallet(tx, {
            userId,
            amount: -value,
            type: "ADJUSTMENT",
            description,
            referenceType: "ADMIN_ADJUSTMENT",
        });
    });
}

// ==================== THỐNG KÊ ====================
async function getAdminWalletSummary() {
    const platform = await ensurePlatformWallet();
    const [pendingCount, paidAgg] = await Promise.all([
        prisma.withdrawRequest.count({ where: { status: { in: ["PENDING", "APPROVED"] } } }),
        prisma.withdrawRequest.aggregate({
            where: { status: "PAID" },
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
            totalPaidOut: paidAgg._sum.amount || 0,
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
    listWithdrawRequests,
    requestWithdraw,
    cancelWithdraw,
    listAllWithdrawRequests,
    approveWithdraw,
    markWithdrawPaid,
    rejectWithdraw,
    listAllTopups,
    adjustBalance,
    getAdminWalletSummary,
};
