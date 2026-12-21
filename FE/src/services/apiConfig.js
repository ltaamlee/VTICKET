/**
 * Cấu hình URL backend, đọc từ biến môi trường build-time của Vite.
 *
 * VITE_API_URL có thể được khai báo theo 2 kiểu tuỳ môi trường:
 *   - origin thuần:  https://vticket-be.onrender.com
 *   - kèm tiền tố:   https://vticket-be.onrender.com/api/v1
 *
 * Module này chuẩn hoá về một dạng duy nhất (origin + "/api/v1") để tránh
 * lỗi "/api/v1/api/v1/..." khi deploy, đồng thời cung cấp origin riêng cho
 * Socket.IO (Socket.IO không nhận hậu tố "/api/v1" vì đó là namespace).
 */

function normalizeOrigin(raw) {
    const trimmed = String(raw || "").trim();
    if (trimmed) {
        // Bỏ dấu "/" cuối và hậu tố "/api/v1" nếu người dùng khai báo kèm.
        return trimmed.replace(/\/+$/, "").replace(/\/api\/v1$/i, "").replace(/\/+$/, "");
    }
    // Không khai báo: khi dev thì trỏ về backend local, khi build production
    // thì dùng đường dẫn tương đối (cùng origin với FE).
    return import.meta.env.DEV ? "http://localhost:5000" : "";
}

const ORIGIN = normalizeOrigin(import.meta.env.VITE_API_URL);

/** Base URL của API, luôn kết thúc bằng "/api/v1" (không có "/" cuối). */
export const API_BASE = `${ORIGIN}/api/v1`;

/** Origin của backend, dùng để kết nối Socket.IO. */
export const API_ORIGIN = ORIGIN || (typeof window !== "undefined" ? window.location.origin : "");
