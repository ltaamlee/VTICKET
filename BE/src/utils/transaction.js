const prisma = require("../config/prisma");
const { ConflictException } = require("../exceptions");

const MAX_ATTEMPTS = 5;
const RETRYABLE_CODES = new Set(["P2034", "P2028"]);
const RETRYABLE_MESSAGE = /write conflict|deadlock|TransientTransactionError/i;

function isRetryable(error) {
    return RETRYABLE_CODES.has(error?.code) || RETRYABLE_MESSAGE.test(error?.message || "");
}

async function runTransaction(fn) {
    let lastError;
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
        try {
            return await prisma.$transaction(fn);
        } catch (error) {
            if (!isRetryable(error) || error instanceof ConflictException) throw error;
            lastError = error;
            await new Promise((resolve) => setTimeout(resolve, 25 * (attempt + 1)));
        }
    }
    throw new ConflictException(
        "Ví đang có giao dịch khác, vui lòng thử lại",
        lastError?.code || null
    );
}

module.exports = { runTransaction };
