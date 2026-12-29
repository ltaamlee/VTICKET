import { apiRequest } from "../../../services/api";

export function getDashboardData({ page = 1, pageSize, startDate, endDate } = {}) {
    const params = new URLSearchParams({
        page: String(page),
    });
    if (pageSize !== undefined && pageSize !== null && pageSize !== "") {
        params.set("pageSize", String(pageSize));
    }
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);

    return apiRequest(`/admin/dashboard?${params.toString()}`, {
        method: "GET",
    });
}

// Hoạt động gần đây (đăng ký, tạo sự kiện, thanh toán, nạp/rút ví...)
export function getRecentActivities({ limit = 10 } = {}) {
    return apiRequest(`/admin/dashboard/activities?limit=${limit}`, {
        method: "GET",
    });
}

// Cảnh báo hệ thống (chỉ trả về cảnh báo có dữ liệu thực tế)
export function getSystemAlerts() {
    return apiRequest("/admin/dashboard/alerts", { method: "GET" });
}

// Số lượng hồ sơ đang chờ xử lý (badge sidebar)
export function getPendingCounts() {
    return apiRequest("/admin/pending-counts", { method: "GET" });
}
