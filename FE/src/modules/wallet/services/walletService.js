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

// Chính sách rút tiền (hạn mức, phí) để xem trước
export function getWithdrawPolicy() {
    return apiRequest("/wallet/withdraw-policy", { method: "GET" });
}

// Huỷ yêu cầu rút tiền đang chờ duyệt
export function cancelWithdrawal(id) {
    return apiRequest(`/wallet/withdrawals/${encodeURIComponent(id)}/cancel`, {
        method: "POST",
    });
}

// ===== Tài khoản ngân hàng nhận tiền =====

// Danh sách tài khoản đã lưu (+ giới hạn số lượng)
export function listBankAccounts() {
    return apiRequest("/wallet/bank-accounts", { method: "GET" });
}

// Thêm tài khoản (chỉ gửi BIN, số TK, tên chủ TK - backend tự tra cứu ngân hàng)
export function createBankAccount(payload) {
    return apiRequest("/wallet/bank-accounts", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateBankAccount(id, payload) {
    return apiRequest(`/wallet/bank-accounts/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(payload),
    });
}

export function setDefaultBankAccount(id) {
    return apiRequest(`/wallet/bank-accounts/${encodeURIComponent(id)}/default`, {
        method: "POST",
    });
}

export function deleteBankAccount(id) {
    return apiRequest(`/wallet/bank-accounts/${encodeURIComponent(id)}`, {
        method: "DELETE",
    });
}

// ===== Admin: chỉ giám sát / đối soát =====

// Ví hệ thống + tổng quan rút tiền
export function getAdminWalletSummary() {
    return apiRequest("/admin/wallet", { method: "GET" });
}

// Tất cả yêu cầu rút tiền (lọc theo trạng thái / từ khoá)
export function listAllWithdrawals(params = {}) {
    return apiRequest(`/admin/withdrawals${toQuery(params)}`, { method: "GET" });
}

// Chi tiết yêu cầu: ảnh chụp TK nhận tiền, QR VietQR, sổ cái liên quan
export function getWithdrawalDetail(id) {
    return apiRequest(`/admin/withdrawals/${encodeURIComponent(id)}`, { method: "GET" });
}

// Duyệt yêu cầu rút tiền của Ban tổ chức.
export function approveWithdrawal(id) {
    return apiRequest(`/admin/withdrawals/${encodeURIComponent(id)}/approve`, {
        method: "POST",
    });
}

// Từ chối yêu cầu rút tiền của Ban tổ chức.
export function rejectWithdrawal(id, reason) {
    return apiRequest(`/admin/withdrawals/${encodeURIComponent(id)}/reject`, {
        method: "POST",
        body: JSON.stringify({ reason }),
    });
}

// Đối soát với cổng chi trả khi yêu cầu treo/timeout (không sửa số dư).
export function reconcileWithdrawal(id) {
    return apiRequest(`/admin/withdrawals/${encodeURIComponent(id)}/reconcile`, {
        method: "POST",
    });
}
