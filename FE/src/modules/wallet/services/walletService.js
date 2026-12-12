import { apiRequest } from "../../../services/api";

/**
 * Service API cho ví điện tử + rút tiền (dùng chung mọi vai trò).
 */

function toQuery(params = {}) {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            search.append(key, String(value));
        }
    });
    const query = search.toString();
    return query ? `?${query}` : "";
}

// Ví của tôi (số dư + lịch sử giao dịch)
export function getMyWallet(params = {}) {
    return apiRequest(`/wallet${toQuery(params)}`, { method: "GET" });
}

// Danh sách yêu cầu rút tiền của tôi
export function listMyWithdrawals(params = {}) {
    return apiRequest(`/wallet/withdrawals${toQuery(params)}`, { method: "GET" });
}

// Tạo yêu cầu rút tiền
export function createWithdrawal(payload) {
    return apiRequest("/wallet/withdrawals", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

// Tạo lượt nạp tiền vào ví (trả về form thanh toán SePay)
export function createTopup(payload) {
    return apiRequest("/wallet/topups", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

// Nạp ví qua PayOS (trả về link thanh toán)
export function createTopupPayos(payload) {
    return apiRequest("/wallet/topups/payos", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

// Đối soát lượt nạp PayOS (khi quay về từ cổng)
export function syncTopupPayos(reference) {
    return apiRequest(`/wallet/topups/${encodeURIComponent(reference)}/payos/sync`, {
        method: "POST",
    });
}

// Đối soát lượt nạp với cổng thanh toán (khi quay về mà IPN chưa tới)
export function syncTopup(reference) {
    return apiRequest(`/wallet/topups/${encodeURIComponent(reference)}/sync`, {
        method: "POST",
    });
}

// Trạng thái một lượt nạp
export function getTopup(reference) {
    return apiRequest(`/wallet/topups/${encodeURIComponent(reference)}`, { method: "GET" });
}

// Huỷ yêu cầu rút tiền đang chờ duyệt
export function cancelWithdrawal(id) {
    return apiRequest(`/wallet/withdrawals/${encodeURIComponent(id)}/cancel`, {
        method: "POST",
    });
}

// ===== Admin =====

// Ví hệ thống + tổng quan rút tiền
export function getAdminWalletSummary() {
    return apiRequest("/admin/wallet", { method: "GET" });
}

// Tất cả yêu cầu rút tiền (lọc theo trạng thái / từ khoá)
export function listAllWithdrawals(params = {}) {
    return apiRequest(`/admin/withdrawals${toQuery(params)}`, { method: "GET" });
}

export function approveWithdrawal(id, note) {
    return apiRequest(`/admin/withdrawals/${encodeURIComponent(id)}/approve`, {
        method: "PUT",
        body: JSON.stringify({ note }),
    });
}

export function markWithdrawalPaid(id, payload = {}) {
    return apiRequest(`/admin/withdrawals/${encodeURIComponent(id)}/paid`, {
        method: "PUT",
        body: JSON.stringify(payload),
    });
}

export function rejectWithdrawal(id, reason) {
    return apiRequest(`/admin/withdrawals/${encodeURIComponent(id)}/reject`, {
        method: "PUT",
        body: JSON.stringify({ reason }),
    });
}
