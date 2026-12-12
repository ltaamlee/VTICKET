import { apiRequest } from "../../../services/api";

/**
 * Service API cho trang Hỗ trợ khách hàng (Admin gửi email hỗ trợ).
 */

function buildQuery(params = {}) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") return;
        searchParams.append(key, String(value));
    });
    const query = searchParams.toString();
    return query ? `?${query}` : "";
}

// Thống kê nhanh
export function getSupportStats() {
    return apiRequest("/admin/support/stats", { method: "GET" });
}

// Lịch sử email hỗ trợ đã gửi
export function listSupportEmails({ page = 1, keyword = "", status = "" } = {}) {
    return apiRequest(
        `/admin/support/emails${buildQuery({ page, keyword: keyword.trim(), status })}`,
        { method: "GET" }
    );
}

// Chi tiết một email đã gửi
export function getSupportEmailDetail(id) {
    return apiRequest(`/admin/support/emails/${encodeURIComponent(id)}`, {
        method: "GET",
    });
}

// Gửi email hỗ trợ tới người dùng
export function sendSupportEmail({ recipientId, subject, contentHtml }) {
    return apiRequest("/admin/support/emails", {
        method: "POST",
        body: JSON.stringify({ recipientId, subject, contentHtml }),
    });
}
