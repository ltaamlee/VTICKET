function generateCode(prefix, now = new Date(), length = 6) {
    const stamp = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
    ].join("");
    const random = Math.random().toString(36).slice(2, 2 + length).toUpperCase();
    return `${prefix}-${stamp}-${random}`;
}

module.exports = { generateCode };
