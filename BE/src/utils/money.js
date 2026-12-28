function roundVnd(value) {
    const amount = Number(value);
    if (!Number.isFinite(amount)) return 0;
    return Math.min(Number.MAX_SAFE_INTEGER, Math.max(-Number.MAX_SAFE_INTEGER, Math.round(amount)));
}

function formatVND(value, symbol = true) {
    const formatted = new Intl.NumberFormat("vi-VN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(roundVnd(value));
    return symbol ? `${formatted} ₫` : formatted;
}

module.exports = { roundVnd, formatVND };
