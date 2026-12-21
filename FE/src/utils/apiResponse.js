/**
 * apiRequest() trả về nguyên envelope của BE:
 *   { success, statusCode, message, data }
 * nên FE đôi khi có response.data.data (data lồng nhau) hoặc response.data
 * tuỳ endpoint. unwrapData() chuẩn hoá về payload thật, bất kể số lớp data.
 */
export function unwrapData(response) {
    let value = response;
    // Bóc tối đa 2 lớp `data` (envelope BE + payload bọc thêm nếu có).
    for (let i = 0; i < 2 && value && typeof value === "object" && "data" in value; i += 1) {
        value = value.data;
    }
    return value ?? {};
}

/** Lấy id của bản ghi vừa tạo từ mọi dạng response có thể. */
export function extractCreatedId(response, keys = ["id", "_id"]) {
    const source = unwrapData(response);

    for (const key of keys) {
        if (source?.[key]) return source[key];
    }

    return null;
}
