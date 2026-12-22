const prisma = require("../config/prisma");

/**
 * Chính sách bán lại vé (Resale).
 *
 * Có 2 tầng cấu hình:
 * - Toàn hệ thống (Admin): SystemSetting key "resale"
 *     { enabled, maxPriceMultiplier, allowOrganizerControl }
 * - Từng sự kiện (Ban tổ chức): Event.resaleEnabled / resaleEndAt / maxResalePrice
 *
 * Quy tắc hiệu lực:
 * - Admin tắt  -> không ai được bán/mua lại, bất kể cấu hình sự kiện.
 * - Admin bật + allowOrganizerControl = false -> bỏ qua cấu hình sự kiện.
 * - Admin bật + allowOrganizerControl = true  -> BTC được bật/tắt cho sự kiện.
 * - Hạn chót đăng bán = min(resaleEndAt ?? startAt, endAt).
 * - Giá tối đa = min(giá gốc * maxPriceMultiplier, maxResalePrice sự kiện, trần tuyệt đối).
 */

const DEFAULT_RESALE_SETTING = {
    enabled: true,
    maxPriceMultiplier: 1.5,
    allowOrganizerControl: true,
};

// Trần tuyệt đối cho giá bán lại (khớp với Payment gateway và FE).
const ABSOLUTE_MAX_PRICE = 1_000_000_000;

const MIN_MULTIPLIER = 1;
const MAX_MULTIPLIER = 10;

// Cache trong RAM: cấu hình ít thay đổi, tránh query mỗi request.
const CACHE_TTL_MS = 60 * 1000;
let cache = { value: null, expiresAt: 0 };

function normalizeMultiplier(raw) {
    const value = Number(raw);

    if (!Number.isFinite(value)) return DEFAULT_RESALE_SETTING.maxPriceMultiplier;

    return Math.min(MAX_MULTIPLIER, Math.max(MIN_MULTIPLIER, value));
}

/**
 * Đọc cấu hình resale toàn hệ thống (đã chuẩn hoá).
 */
async function getResaleSetting() {
    const now = Date.now();

    if (cache.value !== null && cache.expiresAt > now) {
        return cache.value;
    }

    let value = { ...DEFAULT_RESALE_SETTING };

    try {
        const setting = await prisma.systemSetting.findUnique({
            where: { key: "resale" },
            select: { value: true },
        });
        const stored = setting?.value ?? {};

        value = {
            enabled:
                typeof stored.enabled === "boolean"
                    ? stored.enabled
                    : DEFAULT_RESALE_SETTING.enabled,
            maxPriceMultiplier: normalizeMultiplier(stored.maxPriceMultiplier),
            allowOrganizerControl:
                typeof stored.allowOrganizerControl === "boolean"
                    ? stored.allowOrganizerControl
                    : DEFAULT_RESALE_SETTING.allowOrganizerControl,
        };
    } catch {
        // DB lỗi -> dùng mặc định.
    }

    cache = { value, expiresAt: now + CACHE_TTL_MS };
    return value;
}

function invalidateResalePolicyCache() {
    cache = { value: null, expiresAt: 0 };
}

function toDate(value) {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Hạn chót được phép đăng bán / mua vé bán lại của một sự kiện.
 * = min(resaleEndAt ?? startAt, endAt)
 */
function getResaleDeadline(event) {
    const startAt = toDate(event?.startAt);
    const endAt = toDate(event?.endAt);
    const configured = toDate(event?.resaleEndAt);

    let deadline = configured || startAt;

    if (!deadline) return null;

    if (endAt && endAt < deadline) deadline = endAt;

    return deadline;
}

/**
 * Tính cấu hình resale hiệu lực cho một sự kiện.
 *
 * @returns {{
 *   enabled: boolean,
 *   reason: string|null,
 *   deadline: Date|null,
 *   maxPrice: number|null
 * }}
 */
async function resolveEventResale(event, { setting = null, now = new Date() } = {}) {
    const resaleSetting = setting || (await getResaleSetting());

    if (!event) {
        return {
            enabled: false,
            reason: "Không tìm thấy sự kiện",
            deadline: null,
            maxPrice: null,
        };
    }

    if (resaleSetting.enabled === false) {
        return {
            enabled: false,
            reason: "Sàn bán lại vé đang tạm đóng trên hệ thống",
            deadline: null,
            maxPrice: null,
        };
    }

    if (event.status !== "APPROVED") {
        return {
            enabled: false,
            reason: "Sự kiện chưa được phê duyệt hoặc đã ngừng hoạt động",
            deadline: null,
            maxPrice: null,
        };
    }

    if (
        resaleSetting.allowOrganizerControl !== false &&
        event.resaleEnabled === false
    ) {
        return {
            enabled: false,
            reason: "Ban tổ chức không cho phép bán lại vé cho sự kiện này",
            deadline: null,
            maxPrice: null,
        };
    }

    const deadline = getResaleDeadline(event);

    if (deadline && deadline <= now) {
        return {
            enabled: false,
            reason: "Đã hết thời hạn bán lại vé cho sự kiện này",
            deadline,
            maxPrice: null,
        };
    }

    const configuredMax = Number(event.maxResalePrice);
    const maxPrice =
        Number.isFinite(configuredMax) && configuredMax > 0
            ? Math.min(configuredMax, ABSOLUTE_MAX_PRICE)
            : ABSOLUTE_MAX_PRICE;

    return {
        enabled: true,
        reason: null,
        deadline,
        maxPrice,
    };
}

/**
 * Giá bán lại tối đa cho một vé.
 *
 * = min(giá gốc * maxPriceMultiplier, giới hạn giá của sự kiện, trần tuyệt đối)
 * Nếu vé không có giá gốc (vé mời, giá 0) thì chỉ áp giới hạn sự kiện.
 */
function computeMaxResalePrice({ ticketTypePrice, eventMaxPrice, setting }) {
    const multiplier = normalizeMultiplier(setting?.maxPriceMultiplier);
    const originalPrice = Number(ticketTypePrice);
    const eventMax = Number(eventMaxPrice);

    let max = ABSOLUTE_MAX_PRICE;

    if (Number.isFinite(originalPrice) && originalPrice > 0) {
        max = Math.min(max, Math.round(originalPrice * multiplier));
    }

    if (Number.isFinite(eventMax) && eventMax > 0) {
        max = Math.min(max, Math.round(eventMax));
    }

    return max;
}

module.exports = {
    DEFAULT_RESALE_SETTING,
    ABSOLUTE_MAX_PRICE,
    MIN_MULTIPLIER,
    MAX_MULTIPLIER,
    getResaleSetting,
    invalidateResalePolicyCache,
    resolveEventResale,
    computeMaxResalePrice,
    getResaleDeadline,
};
