import { apiDownload, apiRequest } from "../../../services/api";

export function getDashboardData({ startDate, endDate } = {}) {
    const params = new URLSearchParams();
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    const query = params.toString();
    return apiRequest(`/organizer/dashboard${query ? `?${query}` : ""}`, { method: "GET" });
}

// Báo cáo doanh thu chi tiết (doanh số vé, phí nền tảng, hoàn trả, đối soát, kỳ đối soát)
export function getRevenueReport({ startDate, endDate, eventId } = {}) {
    const params = new URLSearchParams();
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    if (eventId) params.set("eventId", eventId);
    const query = params.toString();
    return apiRequest(`/organizer/revenue${query ? `?${query}` : ""}`, { method: "GET" });
}

// Tải báo cáo doanh thu ra file (format: "xlsx" | "csv")
export function exportRevenueReport({ startDate, endDate, eventId } = {}, format = "xlsx") {
    const params = new URLSearchParams();
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    if (eventId) params.set("eventId", eventId);
    params.set("format", format);
    return apiDownload(`/organizer/revenue/export?${params.toString()}`, {
        method: "GET",
        fallbackFilename: `organizer-doanh-thu.${format}`,
    });
}
