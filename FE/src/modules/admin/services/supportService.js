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

// ===== Hộp thư đến: yêu cầu hỗ trợ do người dùng gửi =====

// Danh sách phiếu hỗ trợ người dùng gửi lên (folder: INBOX | UNREAD | SENT | TRASH)
export function listSupportTickets({ page = 1, keyword = "", status = "", folder = "INBOX" } = {}) {
    return apiRequest(
        `/admin/support/tickets${buildQuery({ page, keyword: keyword.trim(), status, folder })}`,
        { method: "GET" }
    );
}

// Chi tiết một phiếu hỗ trợ
export function getSupportTicketDetail(id) {
    return apiRequest(`/admin/support/tickets/${encodeURIComponent(id)}`, {
        method: "GET",
    });
}

// Cập nhật trạng thái xử lý phiếu (OPEN | IN_PROGRESS | RESOLVED | CLOSED)
export function updateSupportTicketStatus(id, status) {
    return apiRequest(`/admin/support/tickets/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
    });
}

// Đánh dấu đã đọc
export function markSupportTicketRead(id) {
    return apiRequest(`/admin/support/tickets/${encodeURIComponent(id)}/read`, { method: "PATCH" });
}

// Bật/tắt sao quan trọng
export function setSupportTicketStarred(id, starred) {
    return apiRequest(`/admin/support/tickets/${encodeURIComponent(id)}/star`, {
        method: "PATCH",
        body: JSON.stringify({ starred }),
    });
}

// Xóa mềm / khôi phục
export function deleteSupportTicket(id) {
    return apiRequest(`/admin/support/tickets/${encodeURIComponent(id)}/delete`, { method: "PATCH" });
}
export function restoreSupportTicket(id) {
    return apiRequest(`/admin/support/tickets/${encodeURIComponent(id)}/restore`, { method: "PATCH" });
}

// Phản hồi ticket (backend lưu DB trước rồi mới gửi email)
export function replySupportTicket(id, { subject, contentHtml }) {
    return apiRequest(`/admin/support/tickets/${encodeURIComponent(id)}/reply`, {
        method: "POST",
        body: JSON.stringify({ subject, contentHtml }),
    });
}
