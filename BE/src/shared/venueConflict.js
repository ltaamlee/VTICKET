const { EventStatus } = require("@prisma/client");
const prisma = require("../config/prisma");

/**
 * Chuẩn hoá địa điểm để so sánh xung đột tài nguyên (cùng địa điểm / cùng sân khấu).
 * Bỏ dấu, khoảng trắng thừa, dấu câu và các từ chỉ số nhà/địa chỉ phụ thông thường
 * để "Nhà hát Bến Thành, Số 6 Mạc Đĩnh Chi..." khớp với "Nhà hát Bến Thành".
 */
function normalizeVenue(location) {
    if (typeof location !== "string") return "";
    return location
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .replace(/\b(so|số|toa|tòa|nha|nhà|duong|đường|phuong|phường|quan|quận|thanh pho|thành phố|tp|hcm|ho chi minh|hồ chí minh|viet nam|việt nam)\b/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function isSameVenue(locationA, locationB) {
    const a = normalizeVenue(locationA);
    const b = normalizeVenue(locationB);
    if (!a || !b) return false;
    if (a === b) return true;

    const shorter = a.length <= b.length ? a : b;
    const longer = a.length <= b.length ? b : a;
    if (shorter.length >= 8 && longer.startsWith(shorter)) return true;

    const wordsA = a.split(" ").filter(Boolean);
    const wordsB = b.split(" ").filter(Boolean);
    const phrasesA = new Set();
    const phrasesB = new Set();
    for (let i = 0; i <= wordsA.length - 2; i += 1) {
        phrasesA.add(wordsA.slice(i, i + 2).join(" "));
    }
    for (let i = 0; i <= wordsB.length - 2; i += 1) {
        phrasesB.add(wordsB.slice(i, i + 2).join(" "));
    }
    for (const phrase of phrasesA) {
        if (phrase.length >= 8 && phrasesB.has(phrase)) return true;
    }
    return false;
}

const ACTIVE_CONFLICT_STATUSES = [
    EventStatus.DRAFT,
    EventStatus.PENDING,
    EventStatus.APPROVED,
    EventStatus.SUSPENDED,
];

/**
 * @param {object} params
 * @param {string} params.location
 * @param {Date|string} params.startAt
 * @param {Date|string} params.endAt
 * @param {string} [params.excludeEventId]
 * @param {object} [params.tx]
 * @returns {Promise<{conflict: object|null, sessions: Array}>}
 */
async function findVenueTimeConflict({
    location,
    startAt,
    endAt,
    excludeEventId = null,
    tx = prisma,
}) {
    const normalized = normalizeVenue(location);
    if (!normalized || !startAt || !endAt) return { conflict: null, sessions: [] };

    const start = new Date(startAt);
    const end = new Date(endAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        return { conflict: null, sessions: [] };
    }

    // Lấy các sự kiện đang hoạt động có khung giờ giao nhau (hoặc suất diễn giao nhau).
    const candidates = await tx.event.findMany({
        where: {
            ...(excludeEventId ? { id: { not: excludeEventId } } : {}),
            status: { in: ACTIVE_CONFLICT_STATUSES },
            OR: [
                { AND: [{ startAt: { lt: end } }, { endAt: { gt: start } }] },
                {
                    sessions: {
                        some: {
                            AND: [{ startAt: { lt: end } }, { endAt: { gt: start } }],
                        },
                    },
                },
            ],
        },
        select: {
            id: true,
            name: true,
            location: true,
            startAt: true,
            endAt: true,
            status: true,
            organizerId: true,
            organizer: { select: { id: true, email: true, profile: { select: { fullName: true } } } },
            sessions: { select: { startAt: true, endAt: true } },
        },
    });

    for (const candidate of candidates) {
        if (isSameVenue(location, candidate.location)) {
            return { conflict: candidate, sessions: [] };
        }
    }

    return { conflict: null, sessions: [] };
}

/**
 * Ném lỗi 409 nếu phát hiện xung đột địa điểm + thời gian.
 */
async function assertNoVenueTimeConflict(params) {
    const { conflict } = await findVenueTimeConflict(params);
    if (!conflict) return;

    const err = new Error(
        `Địa điểm "${conflict.location}" đã được sử dụng trong khung giờ này bởi sự kiện "${conflict.name}"` +
        (conflict.organizer?.profile?.fullName || conflict.organizer?.email
            ? ` (${conflict.organizer?.profile?.fullName || conflict.organizer?.email})`
            : "") +
        ". Vui lòng chọn khung giờ hoặc địa điểm khác."
    );
    err.statusCode = 409;
    throw err;
}

module.exports = {
    normalizeVenue,
    isSameVenue,
    findVenueTimeConflict,
    assertNoVenueTimeConflict,
};
