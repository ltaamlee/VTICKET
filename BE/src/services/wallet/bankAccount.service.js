/**
 * Bank Account Service - Tài khoản ngân hàng nhận tiền của người dùng.
 *
 * Nguyên tắc:
 *  - Một người dùng có nhiều tài khoản nhưng tối đa MỘT tài khoản mặc định.
 *  - Danh tính ngân hàng lấy từ danh mục chuẩn hoá (bank.service), KHÔNG tin
 *    tên/logo do client gửi lên - chỉ nhận BIN (hoặc mã) rồi tự tra cứu.
 *  - Mọi truy vấn đều scope theo `userId`: không thể đọc/sửa/xoá tài khoản của
 *    người khác kể cả khi biết id.
 */

const prisma = require("../../config/prisma");
const bankService = require("../bank/bank.service");
const {
    BadRequestException,
    ConflictException,
    NotFoundException,
} = require("../../exceptions");

const MAX_ACCOUNTS_PER_USER = 5;
const ACCOUNT_NUMBER_PATTERN = /^\d{6,20}$/;
// Tên chủ tài khoản: chữ cái (kể cả tiếng Việt) + khoảng trắng, không chữ số/ký tự đặc biệt.
const ACCOUNT_NAME_PATTERN = /^[A-Za-zÀ-ỹ\s.'-]{2,100}$/;

/** Chuẩn hoá số tài khoản: chỉ giữ chữ số. */
function normalizeAccountNumber(value) {
    return String(value ?? "").replace(/[\s.-]/g, "");
}

/** Chuẩn hoá tên chủ tài khoản: viết hoa, gộp khoảng trắng. */
function normalizeAccountName(value) {
    return String(value ?? "")
        .normalize("NFC")
        .replace(/\s+/g, " ")
        .trim()
        .toUpperCase();
}

function validateAccountNumber(accountNumber) {
    if (!ACCOUNT_NUMBER_PATTERN.test(accountNumber)) {
        throw new BadRequestException(
            "Số tài khoản không hợp lệ (chỉ gồm 6–20 chữ số)"
        );
    }
}

function validateAccountName(accountName) {
    if (!ACCOUNT_NAME_PATTERN.test(accountName)) {
        throw new BadRequestException(
            "Tên chủ tài khoản không hợp lệ (2–100 ký tự chữ, không có chữ số)"
        );
    }
}

/**
 * Dựng dữ liệu ngân hàng chuẩn hoá từ BIN (ưu tiên) hoặc mã ngân hàng.
 * Ném 400 nếu ngân hàng không nằm trong danh mục.
 */
function resolveBank({ bankBin, bankCode }) {
    return bankService.requireBank({ bin: bankBin, code: bankCode });
}

/**
 * Bật/tắt mặc định trong một transaction:
 *  - targetId: tài khoản cần đặt mặc định (null: chỉ bỏ mặc định của các tài khoản khác).
 */
async function setDefaultInTransaction(tx, userId, targetId) {
    await tx.userBankAccount.updateMany({
        where: { userId, isDefault: true, ...(targetId ? { id: { not: targetId } } : {}) },
        data: { isDefault: false },
    });

    if (targetId) {
        await tx.userBankAccount.update({
            where: { id: targetId },
            data: { isDefault: true },
        });
    }
}

// ==================== ĐỌC ====================

async function listBankAccounts(userId) {
    const accounts = await prisma.userBankAccount.findMany({
        where: { userId },
        orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });

    return {
        accounts,
        maxAccounts: MAX_ACCOUNTS_PER_USER,
    };
}

/** Lấy một tài khoản của chính người dùng (ném 404 nếu không phải chủ sở hữu). */
async function getOwnedBankAccount(userId, accountId) {
    const account = await prisma.userBankAccount.findFirst({
        where: { id: accountId, userId },
    });
    if (!account) throw new NotFoundException("Không tìm thấy tài khoản ngân hàng");
    return account;
}

// ==================== GHI ====================

async function createBankAccount(userId, payload = {}) {
    const bank = resolveBank(payload);

    const accountNumber = normalizeAccountNumber(payload.accountNumber);
    validateAccountNumber(accountNumber);

    const accountName = normalizeAccountName(payload.accountName);
    validateAccountName(accountName);

    const count = await prisma.userBankAccount.count({ where: { userId } });
    if (count >= MAX_ACCOUNTS_PER_USER) {
        throw new ConflictException(
            `Chỉ được lưu tối đa ${MAX_ACCOUNTS_PER_USER} tài khoản ngân hàng`
        );
    }

    const existing = await prisma.userBankAccount.findFirst({
        where: { userId, bankBin: bank.bin, accountNumber },
    });
    if (existing) {
        throw new ConflictException("Tài khoản ngân hàng này đã được lưu");
    }

    const hasAny = count > 0;
    // Tài khoản đầu tiên luôn là mặc định; người dùng có thể yêu cầu đặt mặc định.
    const isDefault = !hasAny || payload.isDefault === true;

    return prisma.$transaction(async (tx) => {
        if (isDefault) {
            await setDefaultInTransaction(tx, userId, null);
        }

        const created = await tx.userBankAccount.create({
            data: {
                userId,
                bankBin: bank.bin,
                bankCode: bank.code,
                bankName: bank.shortName,
                bankFullName: bank.name,
                bankLogo: bank.logo || null,
                accountNumber,
                accountName,
                isDefault,
            },
        });

        return created;
    });
}

async function updateBankAccount(userId, accountId, payload = {}) {
    const current = await getOwnedBankAccount(userId, accountId);

    // Ngân hàng: chỉ đổi khi client gửi BIN/mã; nếu không giữ nguyên.
    const hasBankField = payload.bankBin !== undefined || payload.bankCode !== undefined;
    const bank = hasBankField
        ? resolveBank(payload)
        : {
            bin: current.bankBin,
            code: current.bankCode,
            shortName: current.bankName,
            name: current.bankFullName || current.bankName,
            logo: current.bankLogo,
        };

    const accountNumber =
        payload.accountNumber !== undefined
            ? normalizeAccountNumber(payload.accountNumber)
            : current.accountNumber;
    validateAccountNumber(accountNumber);

    const accountName =
        payload.accountName !== undefined
            ? normalizeAccountName(payload.accountName)
            : current.accountName;
    validateAccountName(accountName);

    const duplicate = await prisma.userBankAccount.findFirst({
        where: {
            userId,
            bankBin: bank.bin,
            accountNumber,
            id: { not: accountId },
        },
    });
    if (duplicate) {
        throw new ConflictException("Tài khoản ngân hàng này đã được lưu");
    }

    const wantsDefault = payload.isDefault === true;
    // Không cho bỏ mặc định của tài khoản duy nhất đang mặc định qua update:
    // nếu có nhiều tài khoản thì người dùng có thể chuyển mặc định sang tài khoản khác.
    const keepsDefault = wantsDefault ? true : current.isDefault;

    return prisma.$transaction(async (tx) => {
        if (wantsDefault) {
            await setDefaultInTransaction(tx, userId, accountId);
        }

        return tx.userBankAccount.update({
            where: { id: accountId },
            data: {
                bankBin: bank.bin,
                bankCode: bank.code,
                bankName: bank.shortName,
                bankFullName: bank.name,
                bankLogo: bank.logo || null,
                accountNumber,
                accountName,
                isDefault: keepsDefault,
            },
        });
    });
}

async function setDefaultBankAccount(userId, accountId) {
    await getOwnedBankAccount(userId, accountId);

    return prisma.$transaction(async (tx) => {
        await setDefaultInTransaction(tx, userId, accountId);
        return tx.userBankAccount.findUnique({ where: { id: accountId } });
    });
}

async function deleteBankAccount(userId, accountId) {
    const account = await getOwnedBankAccount(userId, accountId);

    return prisma.$transaction(async (tx) => {
        await tx.userBankAccount.delete({ where: { id: accountId } });

        // Nếu xoá tài khoản mặc định thì chuyển mặc định sang tài khoản mới nhất còn lại.
        if (account.isDefault) {
            const next = await tx.userBankAccount.findFirst({
                where: { userId },
                orderBy: { createdAt: "desc" },
            });
            if (next) {
                await tx.userBankAccount.update({
                    where: { id: next.id },
                    data: { isDefault: true },
                });
            }
        }

        return { id: accountId, deleted: true };
    });
}

module.exports = {
    MAX_ACCOUNTS_PER_USER,
    normalizeAccountNumber,
    normalizeAccountName,
    listBankAccounts,
    getOwnedBankAccount,
    createBankAccount,
    updateBankAccount,
    setDefaultBankAccount,
    deleteBankAccount,
};
