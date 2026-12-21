/**
 * Withdrawal Service - Máy trạng thái rút tiền với payout tự động.
 *
 * Thiết kế tài chính:
 *  - Khi tạo yêu cầu: GIỮ tiền bằng frozenBalance (không trừ balance), có điều
 *    kiện compare-and-set để không giữ vượt số dư khả dụng (balance - frozen).
 *  - Sau khi giữ tiền, gọi PayoutAdapter (mock ở Sandbox/Staging, bank ở Prod).
 *  - Payout XÁC NHẬN thành công -> trừ balance + frozen, cộng totalWithdrawn,
 *    ghi đúng MỘT dòng sổ cái WITHDRAW (idempotencyKey = WITHDRAW_PAID:<id>).
 *  - Payout XÁC NHẬN thất bại / người dùng huỷ -> giải phóng frozen, ghi đúng
 *    MỘT dòng sổ cái WITHDRAW_REFUND (idempotencyKey = WITHDRAW_REFUND:<id>).
 *  - Payout TIMEOUT / không rõ kết quả -> giữ nguyên tiền + trạng thái PROCESSING,
 *    KHÔNG hoàn tiền, chờ đối soát (reconcile) với provider để tránh chuyển hai lần.
 *
 * Không bao giờ giải phóng hai lần: mỗi bước chuyển trạng thái là một updateMany
 * có điều kiện trạng thái nguồn (atomic compare-and-set) và releasedAt chỉ được
 * ghi một lần.
 *
 * Sổ cái (WalletTransaction) là bất biến: ta không sửa/xoá dòng cũ, chỉ thêm.
 */

const prisma = require("../../config/prisma");
const { resolvePageSize } = require("../../shared/pageSize");
const {
    BadRequestException,
    ConflictException,
    NotFoundException,
} = require("../../exceptions");
const PayoutError = require("../payout/PayoutError");

// Tiền còn đang giữ (chưa có kết quả chi trả cuối cùng).
const ACTIVE_STATUSES = ["PENDING", "PROCESSING", "APPROVED"];
// Trạng thái kết thúc.
const TERMINAL_STATUSES = ["PAID", "REJECTED", "CANCELLED", "FAILED"];

const STATUS_LABELS = {
    PENDING: "Chờ chi trả",
    PROCESSING: "Đang chi trả",
    APPROVED: "Đang chuyển khoản",
    PAID: "Hoàn tất",
    REJECTED: "Bị từ chối",
    CANCELLED: "Đã huỷ",
    FAILED: "Thất bại",
};

// Số lần tối đa gọi adapter cho một yêu cầu (tránh vòng lặp vô hạn).
const MAX_PAYOUT_ATTEMPTS = 3;
// MongoDB transaction có thể báo write conflict khi chạy song song -> thử lại.
const TRANSACTION_RETRIES = 5;

function isRetryableTransactionError(error) {
    return error?.code === "P2034" || error?.code === "P2028" ||
        /write conflict|deadlock|TransientTransactionError/i.test(error?.message || "");
}

/** Chạy một transaction, tự thử lại khi gặp write conflict. */
async function runTransaction(fn) {
    let lastError;
    for (let attempt = 0; attempt < TRANSACTION_RETRIES; attempt += 1) {
        try {
            return await prisma.$transaction(fn);
        } catch (error) {
            if (!isRetryableTransactionError(error)) throw error;
            lastError = error;
            await new Promise((resolve) => setTimeout(resolve, 25 * (attempt + 1)));
        }
    }
    throw new ConflictException(
        "Ví đang có giao dịch khác, vui lòng thử lại",
        lastError?.code || null
    );
}

function roundVnd(value) {
    return Math.round(Number(value) || 0);
}

function generateWithdrawCode(now = new Date()) {
    const stamp = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
    ].join("");
    const random = Math.random().toString(36).slice(2, 8).toUpperCase();
    return `WD-${stamp}-${random}`;
}

/** Che số tài khoản khi trả ra API cho chính chủ (vd 0123456789 -> ******6789). */
function maskAccountNumber(accountNumber) {
    const value = String(accountNumber ?? "");
    if (value.length <= 4) return value;
    return `${"*".repeat(value.length - 4)}${value.slice(-4)}`;
}

// ==================== CHÍNH SÁCH RÚT TIỀN ====================

/** Đọc chính sách rút tiền từ System Setting (có giá trị mặc định). */
async function getWithdrawPolicy() {
    const adminSystem = require("../admin/adminSystem.service");
    const setting = (await adminSystem.getSetting("withdraw")) || {};

    const minAmount = roundVnd(setting.minAmount ?? 50_000);
    const maxAmount = roundVnd(setting.maxAmount ?? 500_000_000);
    const feeType = ["NONE", "FIXED", "PERCENT"].includes(setting.feeType)
        ? setting.feeType
        : "NONE";
    const feeValue = Math.max(0, Number(setting.feeValue) || 0);
    const maxPendingRequests = Math.min(
        50,
        Math.max(1, Number(setting.maxPendingRequests) || 3)
    );

    return { minAmount, maxAmount, feeType, feeValue, maxPendingRequests };
}

/**
 * Tính phí rút cho một số tiền yêu cầu. Phí trừ vào số tiền yêu cầu:
 * net = amount - fee (không bao giờ âm).
 */
function calculateFee(amount, policy) {
    const value = roundVnd(amount);
    let fee = 0;

    if (policy?.feeType === "FIXED") fee = roundVnd(policy.feeValue);
    else if (policy?.feeType === "PERCENT") {
        fee = Math.round((value * Number(policy.feeValue || 0)) / 100);
    }

    fee = Math.min(Math.max(0, fee), value);
    return { amount: value, fee, netAmount: value - fee };
}

// ==================== GIỮ / GIẢI PHÓNG TIỀN ====================

/**
 * Giải phóng tiền đang giữ của một yêu cầu đã chuyển sang trạng thái kết thúc
 * KHÔNG chi trả. Chỉ được gọi sau khi updateMany trạng thái đã thành công
 * (người gọi chịu trách nhiệm đảm bảo điều này) -> không thể hoàn hai lần.
 */
async function releaseFunds(tx, request, reasonStatus) {
    const released = await tx.wallet.updateMany({
        where: { id: request.walletId, frozenBalance: { gte: request.amount } },
        data: { frozenBalance: { decrement: request.amount } },
    });
    if (!released.count) {
        throw new ConflictException("Số tiền giữ trong ví không khớp với yêu cầu rút");
    }

    // Đánh dấu dòng GIỮ là đã đảo (không xoá - sổ cái bất biến về mặt số tiền).
    await tx.walletTransaction.updateMany({
        where: { idempotencyKey: `WITHDRAW_HOLD:${request.id}` },
        data: {
            status: "REVERSED",
            description: `Giải phóng tiền giữ cho yêu cầu ${request.requestCode} (${STATUS_LABELS[reasonStatus] || reasonStatus})`,
        },
    });

    // Tiền chưa từng rời balance (chỉ bị giữ ở frozenBalance) nên hoàn tiền là
    // thao tác "giải phóng": ghi nhận đúng một lần bằng idempotencyKey.
    const existingRefund = await tx.walletTransaction.findUnique({
        where: { idempotencyKey: `WITHDRAW_REFUND:${request.id}` },
    });
    if (existingRefund) return existingRefund;

    return tx.walletTransaction.create({
        data: {
            walletId: request.walletId,
            type: "WITHDRAW_REFUND",
            status: "COMPLETED",
            amount: 0,
            description: `Hoàn tiền giữ cho yêu cầu ${request.requestCode} (${STATUS_LABELS[reasonStatus] || reasonStatus})`,
            referenceType: "WITHDRAW_REQUEST",
            referenceId: request.id,
            idempotencyKey: `WITHDRAW_REFUND:${request.id}`,
        },
    });
}

/**
 * Payout thành công: trừ tiền khỏi ví (balance + frozen) và ghi sổ cái chi trả.
 * Chỉ gọi sau khi updateMany status -> PAID thành công (chỉ một lần).
 */
async function settlePayout(tx, request, reference) {
    const updated = await tx.wallet.updateMany({
        where: {
            id: request.walletId,
            frozenBalance: { gte: request.amount },
            balance: { gte: request.amount },
        },
        data: {
            balance: { decrement: request.amount },
            frozenBalance: { decrement: request.amount },
            totalWithdrawn: { increment: request.amount },
        },
    });
    if (!updated.count) {
        throw new ConflictException("Số dư ví không khớp với yêu cầu rút");
    }

    await tx.walletTransaction.updateMany({
        where: { idempotencyKey: `WITHDRAW_HOLD:${request.id}` },
        data: {
            status: "COMPLETED",
            description: `Rút tiền ${request.requestCode} về ${request.bankName} - ${request.bankAccountNumber}`,
        },
    });

    const existing = await tx.walletTransaction.findUnique({
        where: { idempotencyKey: `WITHDRAW_PAID:${request.id}` },
    });
    if (existing) return existing;

    return tx.walletTransaction.create({
        data: {
            walletId: request.walletId,
            type: "WITHDRAW",
            status: "COMPLETED",
            amount: -request.amount,
            description: `Chi trả yêu cầu ${request.requestCode}${
                reference ? ` (mã CK: ${reference})` : ""
            }`,
            referenceType: "WITHDRAW_REQUEST",
            referenceId: request.id,
            idempotencyKey: `WITHDRAW_PAID:${request.id}`,
        },
    });
}

// ==================== THÔNG BÁO ====================

function notifyWithdrawal(request, type, title, body) {
    // Không chặn luồng tiền vì lỗi thông báo.
    const notification = require("../notification/notification.service");
    notification
        .notify({
            type,
            userId: request.userId,
            title,
            body,
            link: "/wallet",
            metadata: {
                amount: request.amount,
                requestCode: request.requestCode,
            },
        })
        .catch((error) => {
            console.error(
                "[Withdraw] Không gửi được thông báo:",
                error.code || error.name || error.message
            );
        });
}

// ==================== PAYOUT ====================

/**
 * Gửi lệnh chi trả sang adapter và cập nhật trạng thái theo kết quả.
 *
 * Idempotent: nếu yêu cầu không còn ở trạng thái có thể chi trả (đã PAID...)
 * thì không làm gì. Adapter cũng idempotent theo idempotencyKey.
 *
 * @returns {Promise<{status: string, reference: string|null}>}
 */
async function processPayout(requestId, { adapter } = {}) {
    const { getPayoutAdapter, getProviderName } = require("../payout");
    const payoutAdapter = adapter || getPayoutAdapter();
    const providerName = payoutAdapter.name || getProviderName();

    // Chỉ nhận yêu cầu đang giữ tiền và chưa vượt số lần gọi.
    const claimed = await prisma.withdrawRequest.updateMany({
        where: {
            id: requestId,
            status: { in: ["PENDING", "APPROVED"] },
            payoutAttempts: { lt: MAX_PAYOUT_ATTEMPTS },
        },
        data: {
            status: "PROCESSING",
            payoutProvider: providerName,
            payoutAttempts: { increment: 1 },
        },
    });

    const request = await prisma.withdrawRequest.findUnique({
        where: { id: requestId },
    });
    if (!request) throw new NotFoundException("Không tìm thấy yêu cầu rút tiền");

    // Không claim được: đã có kết quả (PAID/FAILED...) hoặc đang được xử lý song song.
    if (!claimed.count) {
        return { status: request.status, reference: request.payoutReference };
    }

    const { buildWithdrawTransferContent } = require("../../utils/vietqr");
    const instruction = {
        withdrawalId: request.id,
        requestCode: request.requestCode,
        amount: request.amount,
        netAmount: request.netAmount ?? request.amount,
        currency: request.currency || "VND",
        bankBin: request.bankBin,
        bankCode: request.bankCode,
        bankName: request.bankName,
        accountNumber: request.bankAccountNumber,
        accountHolder: request.bankAccountName,
        idempotencyKey: request.idempotencyKey || `WITHDRAWAL:${request.id}`,
        transferContent: buildWithdrawTransferContent(request.requestCode),
    };

    let result;
    try {
        result = await payoutAdapter.payout(instruction);
    } catch (error) {
        if (error instanceof PayoutError) {
            result = {
                status: error.outcome === "failed" ? "failed" : "unknown",
                providerReference: error.providerReference,
                failureReason: error.message,
            };
        } else {
            // Lỗi không xác định: coi như "không biết" để không hoàn tiền nhầm.
            result = {
                status: "unknown",
                providerReference: null,
                failureReason: error.message || "Lỗi không xác định khi chi trả",
            };
        }
    }

    return applyPayoutResult(request, result);
}

/**
 * Áp kết quả payout vào trạng thái yêu cầu (một lần nhờ CAS trạng thái nguồn).
 */
async function applyPayoutResult(request, result) {
    const status = result?.status;

    if (status === "succeeded") {
        return runTransaction(async (tx) => {
            const changed = await tx.withdrawRequest.updateMany({
                where: { id: request.id, status: "PROCESSING" },
                data: {
                    status: "PAID",
                    processedAt: new Date(),
                    payoutReference:
                        result.providerReference || request.payoutReference || null,
                    failureReason: null,
                },
            });
            if (!changed.count) {
                const current = await tx.withdrawRequest.findUnique({
                    where: { id: request.id },
                });
                return { status: current.status, reference: current.payoutReference };
            }

            await settlePayout(tx, request, result.providerReference);

            notifyWithdrawal(
                request,
                "WITHDRAW_SUCCESS",
                "Rút tiền thành công",
                `Yêu cầu ${request.requestCode} đã được chuyển ${roundVnd(
                    request.netAmount ?? request.amount
                ).toLocaleString("vi-VN")} đ về tài khoản ngân hàng của bạn.`
            );

            return { status: "PAID", reference: result.providerReference || null };
        });
    }

    if (status === "failed") {
        return runTransaction(async (tx) => {
            const changed = await tx.withdrawRequest.updateMany({
                // CAS theo trạng thái nguồn: chỉ một lần chuyển được PROCESSING -> FAILED.
                where: { id: request.id, status: "PROCESSING" },
                data: {
                    status: "FAILED",
                    processedAt: new Date(),
                    releasedAt: new Date(),
                    payoutReference:
                        result.providerReference || request.payoutReference || null,
                    failureReason: String(result.failureReason || "Chi trả thất bại").slice(0, 255),
                },
            });
            if (!changed.count) {
                const current = await tx.withdrawRequest.findUnique({
                    where: { id: request.id },
                });
                return { status: current.status, reference: current.payoutReference };
            }

            await releaseFunds(tx, request, "FAILED");

            notifyWithdrawal(
                request,
                "WITHDRAW_FAILED",
                "Rút tiền thất bại",
                `Yêu cầu ${request.requestCode} không thể chi trả. Toàn bộ tiền đã được hoàn lại vào ví của bạn.`
            );

            return { status: "FAILED", reference: result.providerReference || null };
        });
    }

    // pending / unknown: KHÔNG hoàn tiền, giữ PROCESSING để đối soát sau.
    // Ghi lại reference (nếu có) để reconcile có thể tra cứu.
    if (result?.providerReference) {
        await prisma.withdrawRequest.updateMany({
            where: { id: request.id, status: "PROCESSING" },
            data: { payoutReference: result.providerReference },
        });
    }

    return {
        status: "PROCESSING",
        reference: result?.providerReference || request.payoutReference || null,
    };
}

/**
 * Đối soát một yêu cầu đang treo (PROCESSING/pending/timeout) với provider.
 * Chỉ kết thúc khi provider trả kết quả chắc chắn (succeeded/failed).
 *
 * @param {string} requestId
 * @param {Object} [options]
 * @param {PayoutAdapter} [options.adapter]
 * @param {boolean} [options.dryRun] Chỉ xem kết quả, không ghi.
 */
async function reconcileWithdrawal(requestId, { adapter, dryRun = false } = {}) {
    const { getPayoutAdapter } = require("../payout");
    const payoutAdapter = adapter || getPayoutAdapter();

    const request = await prisma.withdrawRequest.findUnique({
        where: { id: requestId },
    });
    if (!request) throw new NotFoundException("Không tìm thấy yêu cầu rút tiền");

    if (!ACTIVE_STATUSES.includes(request.status)) {
        return {
            request,
            outcome: "already_settled",
            message: `Yêu cầu đã ở trạng thái ${STATUS_LABELS[request.status] || request.status}`,
        };
    }

    const reference = request.payoutReference;
    if (!reference) {
        // Chưa từng gửi payout thành công -> có thể chi trả lại an toàn.
        return {
            request,
            outcome: "no_reference",
            message: "Chưa có mã giao dịch phía provider; có thể xử lý lại an toàn.",
        };
    }

    let result;
    try {
        result = await payoutAdapter.queryStatus(reference);
    } catch (error) {
        return {
            request,
            outcome: "unknown",
            message: `Không tra cứu được trạng thái: ${error.message || error.name}`,
        };
    }

    if (dryRun) {
        return { request, outcome: result.status, providerResult: result };
    }

    if (result.status === "succeeded" || result.status === "failed") {
        // Đưa về PROCESSING để applyPayoutResult dùng đúng CAS trạng thái nguồn.
        await prisma.withdrawRequest.updateMany({
            where: { id: request.id, status: { in: ["PENDING", "APPROVED"] } },
            data: { status: "PROCESSING" },
        });
        const fresh = await prisma.withdrawRequest.findUnique({ where: { id: request.id } });
        const applied = await applyPayoutResult(fresh, result);
        return { request: fresh, outcome: applied.status, providerResult: result };
    }

    return {
        request,
        outcome: result.status,
        providerResult: result,
        message: "Provider chưa có kết quả cuối cùng - thử lại sau.",
    };
}

// ==================== NGƯỜI DÙNG ====================

/**
 * Tạo yêu cầu rút tiền từ ví CÁ NHÂN của chính người dùng.
 *
 * Không cần admin duyệt: yêu cầu được gửi thẳng sang payout adapter. Việc
 * "dành quyền chi trả" cho admin không còn cần thiết vì tiền chỉ rời ví khi
 * adapter xác nhận đã chuyển.
 *
 * @param {string} userId
 * @param {Object} payload
 * @param {string} payload.bankAccountId Tài khoản ngân hàng đã lưu của chính người dùng
 * @param {number} payload.amount
 * @param {string} [payload.note]
 * @param {string} [payload.idempotencyKey] Khoá do client sinh - chống gửi trùng
 */
async function requestWithdraw(userId, { bankAccountId, amount, note = null, idempotencyKey = null } = {}, { adapter } = {}) {
    const policy = await getWithdrawPolicy();
    const value = roundVnd(amount);

    if (!Number.isSafeInteger(value) || value <= 0) {
        throw new BadRequestException("Số tiền rút không hợp lệ");
    }
    if (value < policy.minAmount) {
        throw new BadRequestException(
            `Số tiền rút tối thiểu là ${policy.minAmount.toLocaleString("vi-VN")} đ`
        );
    }
    if (value > policy.maxAmount) {
        throw new BadRequestException(
            `Số tiền rút tối đa là ${policy.maxAmount.toLocaleString("vi-VN")} đ`
        );
    }
    if (typeof bankAccountId !== "string" || !bankAccountId.trim()) {
        throw new BadRequestException("Vui lòng chọn tài khoản ngân hàng nhận tiền");
    }

    const { fee, netAmount } = calculateFee(value, policy);
    if (netAmount <= 0) {
        throw new BadRequestException("Số tiền sau khi trừ phí phải lớn hơn 0");
    }

    // Khoá chống gửi trùng từ client (ví dụ bấm 2 lần): phải scope theo user.
    // Khi client không gửi khoá, sinh khoá ngẫu nhiên để cột @unique luôn có giá trị.
    const clientKey = idempotencyKey && String(idempotencyKey).trim();
    const idemKey = clientKey
        ? `WD_IDEM:${userId}:${clientKey.slice(0, 64)}`
        : `WD_AUTO:${require("crypto").randomUUID()}`;

    if (clientKey) {
        const existed = await prisma.withdrawRequest.findUnique({
            where: { idempotencyKey: idemKey },
        });
        if (existed) {
            return { request: sanitizeForOwner(existed), idempotentReplay: true };
        }
    }

    // Tài khoản nhận tiền phải thuộc chính người dùng (chống dùng TK người khác).
    const bankAccount = await prisma.userBankAccount.findFirst({
        where: { id: bankAccountId, userId },
    });
    if (!bankAccount) {
        throw new NotFoundException("Không tìm thấy tài khoản ngân hàng");
    }

    const pendingCount = await prisma.withdrawRequest.count({
        where: { userId, status: { in: ACTIVE_STATUSES } },
    });
    if (pendingCount >= policy.maxPendingRequests) {
        throw new ConflictException(
            `Bạn đang có ${pendingCount} yêu cầu rút chờ xử lý. Vui lòng chờ xử lý xong trước khi tạo thêm.`
        );
    }

    const walletService = require("./wallet.service");

    const requester = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: { select: { roleName: true } } },
    });
    const roleName = requester?.role?.roleName || "USER";

    let request;
    try {
        request = await runTransaction(async (tx) => {
            const wallet = await walletService.ensureWallet(userId, tx);

            // Giữ tiền: chỉ thành công nếu số dư khả dụng (balance - frozen) đủ.
            const available = roundVnd(wallet.balance - wallet.frozenBalance);
            if (available < value) {
                throw new ConflictException("Số dư khả dụng không đủ để rút");
            }

            const reserved = await tx.wallet.updateMany({
                where: {
                    id: wallet.id,
                    frozenBalance: wallet.frozenBalance, // CAS: không ai giữ cùng lúc
                    balance: { gte: wallet.frozenBalance + value },
                },
                data: { frozenBalance: { increment: value } },
            });
            if (!reserved.count) {
                throw new ConflictException("Ví vừa có giao dịch khác, vui lòng thử lại");
            }

            const created = await tx.withdrawRequest.create({
                data: {
                    requestCode: generateWithdrawCode(),
                    walletId: wallet.id,
                    userId,
                    amount: value,
                    fee,
                    netAmount,
                    status: "PENDING",
                    currency: "VND",
                    idempotencyKey: idemKey,
                    userBankAccountId: bankAccount.id,
                    // Ảnh chụp: không phụ thuộc tài khoản đã lưu về sau.
                    bankBin: bankAccount.bankBin,
                    bankCode: bankAccount.bankCode,
                    bankName: bankAccount.bankName,
                    bankAccountNumber: bankAccount.accountNumber,
                    bankAccountName: bankAccount.accountName,
                    note: note ? String(note).trim().slice(0, 255) : null,
                },
            });

            // Sổ cái cho khoản tiền đang GIỮ: đây là bút toán đặt chỗ, tiền chỉ
            // chuyển từ balance sang frozenBalance nên CHƯA rời ví -> amount = 0.
            // Dòng ghi nợ thật (-amount) chỉ xuất hiện khi payout xác nhận xong.
            await tx.walletTransaction.create({
                data: {
                    walletId: wallet.id,
                    type: "WITHDRAW",
                    status: "PENDING",
                    amount: 0,
                    description: `Giữ tiền cho yêu cầu rút ${created.requestCode}`,
                    referenceType: "WITHDRAW_REQUEST",
                    referenceId: created.id,
                    idempotencyKey: `WITHDRAW_HOLD:${created.id}`,
                },
            });

            return created;
        });
    } catch (error) {
        // Trùng idempotencyKey (hai request song song cùng khoá): trả bản đã có.
        if (error?.code === "P2002" && clientKey) {
            const existed = await prisma.withdrawRequest.findUnique({
                where: { idempotencyKey: idemKey },
            });
            if (existed) return { request: sanitizeForOwner(existed), idempotentReplay: true };
        }
        throw error;
    }

    // Ban tổ chức (ORGANIZER) rút tiền phải chờ Admin duyệt trước khi chi trả;
    // Khách hàng (USER) rút tiền tự động qua payout adapter.
    if (roleName === "ORGANIZER") {
        return {
            request: sanitizeForOwner(request),
            requiresApproval: true,
        };
    }

    // Tiền đã giữ an toàn trong ví; giờ mới gọi payout. Lỗi payout được xử lý
    // bên trong processPayout (không ném ra ngoài để yêu cầu không bị kẹt).
    const payout = await processPayout(request.id, { adapter });

    const fresh = await prisma.withdrawRequest.findUnique({ where: { id: request.id } });

    return {
        request: sanitizeForOwner(fresh || request),
        payout,
    };
}

/**
 * Admin duyệt yêu cầu rút tiền của Ban tổ chức (PENDING -> APPROVED -> processPayout).
 */
async function approveWithdraw(requestId, adminId, { adapter } = {}) {
    const existing = await prisma.withdrawRequest.findUnique({ where: { id: requestId } });
    if (!existing) throw new NotFoundException("Không tìm thấy yêu cầu rút tiền");

    const claimed = await prisma.withdrawRequest.updateMany({
        where: { id: requestId, status: "PENDING" },
        data: {
            status: "APPROVED",
            processedBy: adminId,
            processedAt: new Date(),
        },
    });
    if (!claimed.count) {
        throw new ConflictException("Yêu cầu rút tiền không ở trạng thái chờ duyệt");
    }

    const payout = await processPayout(requestId, { adapter });
    const fresh = await prisma.withdrawRequest.findUnique({ where: { id: requestId } });
    return { request: fresh || existing, payout };
}

/**
 * Admin từ chối yêu cầu rút tiền đang chờ duyệt -> giải phóng tiền giữ.
 */
async function rejectWithdraw(requestId, adminId, { reason } = {}) {
    const cleanReason =
        typeof reason === "string" && reason.trim()
            ? reason.trim().slice(0, 255)
            : "Bị quản trị viên từ chối";

    const updated = await runTransaction(async (tx) => {
        const request = await tx.withdrawRequest.findUnique({ where: { id: requestId } });
        if (!request) throw new NotFoundException("Không tìm thấy yêu cầu rút tiền");

        const changed = await tx.withdrawRequest.updateMany({
            where: { id: requestId, status: "PENDING" },
            data: {
                status: "REJECTED",
                processedBy: adminId,
                processedAt: new Date(),
                releasedAt: new Date(),
                note: cleanReason,
            },
        });
        if (!changed.count) {
            throw new ConflictException("Yêu cầu rút tiền không ở trạng thái chờ duyệt");
        }

        await releaseFunds(tx, request, "REJECTED");

        notifyWithdrawal(
            request,
            "WITHDRAW_REJECTED",
            "Yêu cầu rút tiền bị từ chối",
            `Yêu cầu ${request.requestCode} đã bị từ chối (${cleanReason}). Toàn bộ tiền đã được hoàn lại vào ví của bạn.`
        );

        return tx.withdrawRequest.findUnique({ where: { id: requestId } });
    });

    return { request: updated };
}

/** Bỏ các trường nội bộ khi trả yêu cầu cho chính chủ. */
function sanitizeForOwner(request) {
    if (!request) return null;
    const {
        walletId,
        processedBy,
        transferEvidence,
        ...rest
    } = request;
    return {
        ...rest,
        bankAccountNumberMasked: maskAccountNumber(request.bankAccountNumber),
    };
}

async function listWithdrawRequests(userId, { page = 1, status } = {}) {
    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = await resolvePageSize();

    const where = { userId };
    if (status && status !== "all" && STATUS_LABELS[status]) where.status = status;

    const [requests, total] = await Promise.all([
        prisma.withdrawRequest.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (currentPage - 1) * pageSize,
            take: pageSize,
        }),
        prisma.withdrawRequest.count({ where }),
    ]);

    return {
        requests: requests.map(sanitizeForOwner),
        policy: await getWithdrawPolicy(),
        pagination: {
            currentPage,
            pageSize,
            totalItems: total,
            totalPages: Math.ceil(total / pageSize),
        },
    };
}

async function getWithdrawRequest(userId, requestId) {
    const request = await prisma.withdrawRequest.findFirst({
        where: { id: requestId, userId },
    });
    if (!request) throw new NotFoundException("Không tìm thấy yêu cầu rút tiền");
    return sanitizeForOwner(request);
}

/**
 * Người dùng tự huỷ yêu cầu chưa chi trả -> giải phóng tiền giữ.
 * Chỉ an toàn khi tiền chưa được chuyển: PROCESSING/PENDING/APPROVED.
 */
async function cancelWithdraw(userId, requestId) {
    return runTransaction(async (tx) => {
        const request = await tx.withdrawRequest.findFirst({
            where: { id: requestId, userId },
        });
        if (!request) throw new NotFoundException("Không tìm thấy yêu cầu rút tiền");

        // Tiền vẫn đang giữ trong ví (chưa có kết quả payout thành công): được huỷ.
        const changed = await tx.withdrawRequest.updateMany({
            where: { id: requestId, userId, status: { in: ACTIVE_STATUSES } },
            data: {
                status: "CANCELLED",
                processedAt: new Date(),
                releasedAt: new Date(),
                note: request.note || "Người dùng tự huỷ",
            },
        });
        if (!changed.count) {
            throw new ConflictException("Yêu cầu đã được chi trả, không thể huỷ");
        }

        await releaseFunds(tx, request, "CANCELLED");

        return { id: request.id, status: "CANCELLED" };
    });
}

// ==================== ADMIN GIÁM SÁT / ĐỐI SOÁT ====================

async function listAllWithdrawRequests({ status, keyword, organizerId, page = 1 } = {}) {
    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = await resolvePageSize();

    // Trang admin chỉ hiển thị yêu cầu rút của Ban tổ chức / Admin.
    // Ví cá nhân của khách hàng (USER) rút tự động qua payout adapter nên
    // không cần admin theo dõi; USER vẫn rút được bình thường.
    const where = {
        user: {
            ...(organizerId && String(organizerId).trim() ? { id: String(organizerId).trim() } : {}),
            role: { roleName: { in: ["ORGANIZER", "ADMIN"] } },
        },
    };
    if (status && status !== "all") where.status = status;
    if (keyword && typeof keyword === "string" && keyword.trim()) {
        const term = keyword.trim();
        where.OR = [
            { requestCode: { contains: term, mode: "insensitive" } },
            { bankAccountNumber: { contains: term, mode: "insensitive" } },
            { bankAccountName: { contains: term, mode: "insensitive" } },
            { bankName: { contains: term, mode: "insensitive" } },
            { payoutReference: { contains: term, mode: "insensitive" } },
            { user: { email: { contains: term, mode: "insensitive" } } },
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

/** Chi tiết một yêu cầu (kèm QR VietQR + sổ cái liên quan). */
async function getWithdrawDetail(requestId) {
    const request = await prisma.withdrawRequest.findUnique({
        where: { id: requestId },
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
    });
    if (!request) throw new NotFoundException("Không tìm thấy yêu cầu rút tiền");

    const { buildVietQrUrl, buildWithdrawTransferContent } = require("../../utils/vietqr");
    const transferContent = buildWithdrawTransferContent(request.requestCode);

    const vietQrUrl = buildVietQrUrl({
        bankBin: request.bankBin,
        accountNumber: request.bankAccountNumber,
        amount: request.netAmount ?? request.amount,
        addInfo: transferContent,
        accountName: request.bankAccountName,
    });

    const ledger = await prisma.walletTransaction.findMany({
        where: { referenceType: "WITHDRAW_REQUEST", referenceId: request.id },
        orderBy: { createdAt: "asc" },
    });

    return {
        request,
        statusLabel: STATUS_LABELS[request.status] || request.status,
        transferContent,
        vietQrUrl,
        ledger,
    };
}

module.exports = {
    ACTIVE_STATUSES,
    TERMINAL_STATUSES,
    STATUS_LABELS,
    MAX_PAYOUT_ATTEMPTS,
    maskAccountNumber,
    getWithdrawPolicy,
    calculateFee,
    requestWithdraw,
    listWithdrawRequests,
    getWithdrawRequest,
    cancelWithdraw,
    approveWithdraw,
    rejectWithdraw,
    processPayout,
    reconcileWithdrawal,
    listAllWithdrawRequests,
    getWithdrawDetail,
};
