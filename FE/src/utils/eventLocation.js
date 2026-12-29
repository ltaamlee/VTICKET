const URL_PATTERN =
    /(?:https?:\/\/|www\.)[^\s]+|(?:meet\.google\.com|zoom\.us|teams\.microsoft\.com|discord\.gg)\/[^\s]+/i;

/**
 * Trích xuất URL hợp lệ từ chuỗi địa điểm/link sự kiện (nếu có).
 * Trả về URL đã chuẩn hóa (có https://) hoặc null nếu không phải link.
 */
export function extractLocationUrl(location) {
    if (!location || typeof location !== "string") return null;
    const match = location.trim().match(URL_PATTERN);
    if (!match) return null;
    const raw = match[0].replace(/[),.;]+$/, "");
    return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

