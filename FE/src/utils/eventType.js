export function isOnlineEvent(event) {
    if (!event) return false;
    if (event.eventType) return event.eventType === "ONLINE";
    const location = String(event.location || "").toLowerCase();
    return ["online", "trực tuyến", "zoom", "meet"].some((keyword) =>
        location.includes(keyword)
    );
}
