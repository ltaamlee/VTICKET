export const formatVnd = (value) =>
    new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(Number(value) || 0);

export const formatDateTime = (value) =>
    value ? new Date(value).toLocaleString("vi-VN") : "—";

// Nhãn hiển thị cho từng loại giao dịch ví
export const WALLET_TX_LABELS = {
    RESALE_SALE: "Bán vé lại",
    EVENT_REVENUE: "Doanh thu sự kiện",
    PLATFORM_FEE: "Phí sàn",
    WITHDRAW: "Rút tiền",
    WITHDRAW_REFUND: "Hoàn tiền rút",
    WALLET_TOPUP: "Nạp tiền ví",
    WALLET_PAYMENT: "Thanh toán bằng ví",
    REFUND: "Hoàn tiền đơn hàng",
    ADJUSTMENT: "Điều chỉnh",
};


export const WALLET_TX_FILTERS = [
    { key: "all", label: "Tất cả" },
    { key: "WALLET_TOPUP", label: "Nạp tiền" },
    { key: "WALLET_PAYMENT", label: "Thanh toán vé" },
    { key: "REFUND", label: "Hoàn tiền" },
    { key: "EVENT_REVENUE", label: "Doanh thu sự kiện", roles: ["ORGANIZER", "ADMIN"] },
    { key: "RESALE_SALE", label: "Bán vé lại", roles: ["USER", "ORGANIZER"] },
    { key: "WITHDRAW", label: "Rút tiền" },
    { key: "ADJUSTMENT", label: "Điều chỉnh", roles: ["ADMIN"] },
];

// Trạng thái yêu cầu rút tiền (enum BE: PENDING/PROCESSING/PAID/APPROVED/REJECTED/CANCELLED/FAILED)
// Người dùng gửi yêu cầu là tiền được giữ ngay và yêu cầu được gửi thẳng tới
// cổng chi trả tự động - KHÔNG cần admin duyệt.
// PENDING = vừa tạo, đang gửi chi trả; PROCESSING = cổng chi trả đang xử lý
// (hoặc chờ đối soát khi timeout); PAID = chi trả thành công.
export const WITHDRAW_STATUS_META = {
    PENDING: { label: "Chờ chi trả", tone: "warning" },
    PROCESSING: { label: "Đang chi trả", tone: "info" },
    APPROVED: { label: "Đang chuyển khoản", tone: "info" },
    PAID: { label: "Hoàn tất", tone: "success" },
    REJECTED: { label: "Bị từ chối", tone: "danger" },
    CANCELLED: { label: "Đã huỷ", tone: "neutral" },
    FAILED: { label: "Thất bại", tone: "rose" },
};

// Trạng thái còn hiệu lực (tiền đang được giữ, người dùng vẫn huỷ được).
export const WITHDRAW_ACTIVE_STATUSES = ["PENDING", "PROCESSING", "APPROVED"];

export const WITHDRAW_FILTERS = [
    { key: "all", label: "Tất cả" },
    { key: "PENDING", label: "Chờ chi trả" },
    { key: "PROCESSING", label: "Đang chi trả" },
    { key: "PAID", label: "Hoàn tất" },
    { key: "REJECTED", label: "Bị từ chối" },
    { key: "CANCELLED", label: "Đã huỷ" },
    { key: "FAILED", label: "Thất bại" },
];
