import { apiRequest } from "../../../services/api";
import { buildQuery } from "../../../utils/query";

export async function getEvents(queryParams = {}) {
    return apiRequest(`/events${buildQuery(queryParams)}`, { method: "GET" });
}

/**
 * Lấy thông tin chi tiết một sự kiện theo ID (ObjectId) hoặc Slug
 * @param {string} idOrSlug 
 * @returns {Promise<Object>}
 */
export async function getEventDetail(idOrSlug) {
    if (!idOrSlug) {
        throw new Error("Mã sự kiện không hợp lệ");
    }

    return apiRequest(`/events/${encodeURIComponent(idOrSlug)}`, {
        method: "GET",
    });
}

export async function getAvailableSeats(eventId, sessionId) {
    const params = new URLSearchParams();
    if (sessionId) params.set("sessionId", sessionId);
    const query = params.toString();
    return apiRequest(`/events/${encodeURIComponent(eventId)}/seats${query ? `?${query}` : ""}`);
}

/**
 * Lấy danh sách sự kiện nổi bật (phục vụ Hero / Banner / Trang chủ)
 * @param {number} limit 
 * @returns {Promise<Object>}
 */
export async function getFeaturedEvents(limit = 6) {
    return apiRequest(`/events/featured?limit=${limit}`, {
        method: "GET",
    });
}

/**
 * Lấy danh sách sự kiện sắp diễn ra
 * @param {number} limit 
 * @returns {Promise<Object>}
 */
export async function getUpcomingEvents(limit = 8) {
    return apiRequest(`/events/upcoming?limit=${limit}`, {
        method: "GET",
    });
}

/**
 * Lấy danh sách danh mục phục vụ bộ lọc tìm kiếm
 * @returns {Promise<Object>}
 */
export async function getCategories({ page = 1, pageSize = 100, keyword = "" } = {}) {
    return apiRequest(`/categories${buildQuery({ page, pageSize, keyword })}`, {
        method: "GET",
    });
}

