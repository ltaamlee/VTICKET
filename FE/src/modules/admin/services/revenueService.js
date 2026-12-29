import { apiDownload, apiRequest } from "../../../services/api";

function toQuery({ startDate, endDate, eventId, organizerId, format } = {}) {
    const params = new URLSearchParams();
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    if (eventId) params.set("eventId", eventId);
    if (organizerId) params.set("organizerId", organizerId);
    if (format) params.set("format", format);
    const query = params.toString();
    return query ? `?${query}` : "";
}

export function getRevenueReport(params = {}) {
    return apiRequest(`/admin/revenue${toQuery(params)}`, { method: "GET" });
}

// Tải báo cáo doanh thu file (format: "xlsx" | "csv")
export function exportRevenueReport(params = {}, format = "xlsx") {
    const fallbackFilename = `admin-doanh-thu.${format}`;
    return apiDownload(`/admin/revenue/export${toQuery({ ...params, format })}`, {
        method: "GET",
        fallbackFilename,
    });
}
