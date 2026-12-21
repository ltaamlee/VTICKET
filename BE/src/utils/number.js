function toNumber(value, fallback = null) {
    if (value === undefined || value === null || value === "") return fallback;
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
}

module.exports = { toNumber };
