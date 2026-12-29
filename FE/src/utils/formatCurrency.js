const VND_FORMATTER = new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
});

const COMPACT_FORMATTER = new Intl.NumberFormat("vi-VN", {
    notation: "compact",
    maximumFractionDigits: 1,
});

export function formatVND(value, symbol = true) {
    const amount = Number(value);
    const safe = Number.isFinite(amount)
        ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(-Number.MAX_SAFE_INTEGER, Math.round(amount)))
        : 0;
    const formatted = VND_FORMATTER.format(safe);
    return symbol ? `${formatted} ₫` : formatted;
}

export function compactNumber(value) {
    const amount = Number(value);
    return Number.isFinite(amount) ? COMPACT_FORMATTER.format(amount) : "0";
}

export function parseVND(value) {
    if (typeof value === "number") return Number(value);
    if (typeof value !== "string") return 0;
    const digits = value.replace(/[^\d]/g, "");
    return digits ? Number(digits) : 0;
}
