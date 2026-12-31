const URL_PATTERN =
    /(?:https?:\/\/|www\.)[^\s]+|(?:meet\.google\.com|zoom\.us|teams\.microsoft\.com|discord\.gg)\/[^\s]+/i;

/** Trích xuất link họp trực tuyến từ chuỗi do BTC nhập. */
function extractOnlineMeetingUrl(input) {
    if (typeof input !== "string" || !input.trim()) return null;
    const match = input.trim().match(URL_PATTERN);
    if (!match) return null;
    const raw = match[0].replace(/[),.;]+$/, "");
    return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

/** Xóa link họp khỏi location để không bao giờ lộ ra ngoài vé. */
function stripOnlineMeetingUrl(input) {
    if (typeof input !== "string") return "";
    return input
        .replace(URL_PATTERN, "")
        .replace(/[\s|,;–—-]+$/g, "")
        .trim();
}

/**
 * Tách nền tảng/địa điểm công khai và link họp bảo mật từ chuỗi nhập của BTC.
 */
function splitOnlineLocation(input) {
    const raw = String(input || "").trim();
    if (!raw) return { location: "", onlineMeetingUrl: null };

    const url = extractOnlineMeetingUrl(raw);
    if (!url) return { location: raw, onlineMeetingUrl: null };

    const platform = stripOnlineMeetingUrl(raw) ||
        (url.includes("meet.google.com")
            ? "Google Meet"
            : url.includes("zoom.us")
              ? "Zoom Meeting"
              : url.includes("teams.microsoft.com")
                ? "Microsoft Teams"
                : "Trực tuyến");

    return { location: platform, onlineMeetingUrl: url };
}

module.exports = {
    extractOnlineMeetingUrl,
    stripOnlineMeetingUrl,
    splitOnlineLocation,
};
