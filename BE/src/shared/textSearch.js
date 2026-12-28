/**
 * Chuẩn hóa chuỗi tiếng Việt về dạng chữ thường không dấu (gồm cả đ/Đ -> d)
 * để hỗ trợ tìm kiếm không phân biệt dấu và hoa/thường.
 *
 * @param {string} value
 * @returns {string}
 */
function normalizeVietnamese(value) {
    if (value === null || value === undefined) return "";
    return String(value)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[đĐ]/g, "d")
        .toLowerCase()
        .trim();
}

/**
 * Kiểm tra xem ít nhất một trường trong `fields` có chứa `keyword` (không dấu) hay không.
 *
 * @param {Array<string|null|undefined>} fields
 * @param {string} keyword
 * @returns {boolean}
 */
function matchesVietnameseKeyword(fields, keyword) {
    const normalizedKeyword = normalizeVietnamese(keyword);
    if (!normalizedKeyword) return true;

    return fields.some((field) =>
        normalizeVietnamese(field).includes(normalizedKeyword)
    );
}

module.exports = {
    normalizeVietnamese,
    matchesVietnameseKeyword,
};

