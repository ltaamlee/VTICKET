function roundVnd(value) {
    return Math.round(Number(value) || 0);
}

function formatMoney(value) {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(roundVnd(value));
}

module.exports = { roundVnd, formatMoney };
