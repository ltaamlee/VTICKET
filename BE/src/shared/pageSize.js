const prisma = require("../config/prisma");

const FALLBACK_PAGE_SIZE = 10;
const MIN_PAGE_SIZE = 1;
const MAX_PAGE_SIZE = 100;

// Cache trong RAM: cau hinh phan trang it khi thay doi nen khong
// can query DB moi request.
const CACHE_TTL_MS = 60 * 1000;

let cache = {
    value: null,
    expiresAt: 0,
};

/**
 * Doc so dong mac dinh moi trang tu cau hinh he thong ("general").
 * Neu khong doc duoc (DB loi, cau hinh chua ton tai) thi dung gia tri mac dinh.
 *
 * @returns {Promise<number>} So dong moi trang (1..100).
 */
function normalizePage(page) {
    const parsed = Number(page);
    return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
}

async function getDefaultPageSize() {
    const now = Date.now();

    if (cache.value !== null && cache.expiresAt > now) {
        return cache.value;
    }

    try {
        const setting = await prisma.systemSetting.findUnique({
            where: { key: "general" },
            select: { value: true },
        });

        const raw = setting?.value?.defaultPageSize;
        const parsed = Number(raw);

        cache = {
            value: raw !== null && raw !== "" && Number.isInteger(parsed)
                ? Math.min(MAX_PAGE_SIZE, Math.max(MIN_PAGE_SIZE, parsed))
                : FALLBACK_PAGE_SIZE,
            expiresAt: now + CACHE_TTL_MS,
        };

        return cache.value;
    } catch {
        return FALLBACK_PAGE_SIZE;
    }
}

/**
 * Xoa cache (goi sau khi Admin luu cau hinh phan trang).
 */
function invalidatePageSizeCache() {
    cache = { value: null, expiresAt: 0 };
}

/**
 * Chuan hoa pageSize tu query param, co fallback ve cau hinh he thong.
 *
 * @param {string|number} [requested] Gia tri client gui len (neu co).
 * @param {number} [fallback]        Gia tri fallback khi client khong gui.
 * @returns {Promise<number>}
 */
async function resolvePageSize(requested, fallback = FALLBACK_PAGE_SIZE) {
    const parsed = Number(requested);

    if (Number.isInteger(parsed) && parsed >= MIN_PAGE_SIZE && parsed <= MAX_PAGE_SIZE) {
        return parsed;
    }

    // Client khong chi dinh -> dung cau hinh he thong.
    if (requested === undefined || requested === null || requested === "") {
        return getDefaultPageSize();
    }

    return fallback;
}

module.exports = {
    getDefaultPageSize,
    normalizePage,
    invalidatePageSizeCache,
    resolvePageSize,
    FALLBACK_PAGE_SIZE,
    MIN_PAGE_SIZE,
    MAX_PAGE_SIZE,
};
