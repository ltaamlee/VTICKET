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

// Trạng thái yêu cầu rút tiền
export const WITHDRAW_STATUS_META = {
    PENDING: { label: "Chờ duyệt", tone: "warning" },
    APPROVED: { label: "Đã duyệt", tone: "info" },
    PAID: { label: "Đã chuyển khoản", tone: "success" },
    REJECTED: { label: "Bị từ chối", tone: "danger" },
    CANCELLED: { label: "Đã huỷ", tone: "neutral" },
};

export const WITHDRAW_FILTERS = [
    { key: "all", label: "Tất cả" },
    { key: "PENDING", label: "Chờ duyệt" },
    { key: "APPROVED", label: "Đã duyệt" },
    { key: "PAID", label: "Đã chuyển khoản" },
    { key: "REJECTED", label: "Bị từ chối" },
    { key: "CANCELLED", label: "Đã huỷ" },
];
