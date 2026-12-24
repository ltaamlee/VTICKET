export { formatVnd } from "../../../utils/formatCurrency";
export { formatDateTime } from "../../../utils/date";

export const WALLET_TX_LABELS = {
    RESALE_SALE: "Bán vé lại",
    EVENT_REVENUE: "Doanh thu sự kiện",
    PLATFORM_FEE: "Phí sàn",
    WITHDRAW: "Rút tiền",
    WITHDRAW_REFUND: "Hoàn tiền rút",
    WALLET_TOPUP: "Nạp tiền ví qua SePay",
    WALLET_PAYMENT: "Trừ số dư ví mua vé",
    REFUND: "Hoàn tiền đơn hàng",
    ADJUSTMENT: "Điều chỉnh",
};

export const WALLET_TX_STATUS_META = {
    PENDING: { label: "Đang xử lý", tone: "warning" },
    COMPLETED: { label: "Hoàn tất", tone: "success" },
    REVERSED: { label: "Đã đảo", tone: "neutral" },
};

export const WALLET_REFERENCE_TYPE_LABELS = {
    ORDER: "Đơn hàng",
    RESALE_ORDER: "Đơn mua vé bán lại",
    WITHDRAW_REQUEST: "Yêu cầu rút tiền",
    WALLET_TOPUP: "Nạp tiền ví",
};


export const WALLET_TX_FILTERS = [
    { key: "all", label: "Tất cả" },
    { key: "WALLET_TOPUP", label: "Nạp tiền SePay", roles: ["USER"] },
    { key: "WALLET_PAYMENT", label: "Trừ số dư mua vé", roles: ["USER"] },
    { key: "REFUND", label: "Hoàn tiền", roles: ["USER"] },
    { key: "EVENT_REVENUE", label: "Doanh thu sự kiện", roles: ["ORGANIZER", "ADMIN"] },
    { key: "RESALE_SALE", label: "Bán vé lại", roles: ["USER"] },
    { key: "WITHDRAW", label: "Rút tiền" },
    { key: "ADJUSTMENT", label: "Điều chỉnh", roles: ["ADMIN"] },
];

export const WITHDRAW_STATUS_META = {
    PENDING: { label: "Chờ xử lý", tone: "warning" },
    PROCESSING: { label: "Đang chi trả", tone: "info" },
    APPROVED: { label: "Đang chuyển khoản", tone: "info" },
    PAID: { label: "Hoàn tất", tone: "success" },
    REJECTED: { label: "Bị từ chối", tone: "danger" },
    CANCELLED: { label: "Đã huỷ", tone: "neutral" },
    FAILED: { label: "Thất bại", tone: "rose" },
};

export const WITHDRAW_ACTIVE_STATUSES = ["PENDING", "PROCESSING", "APPROVED"];
export const RECONCILABLE_WITHDRAW_STATUSES = ["PROCESSING", "APPROVED"];

export const WITHDRAW_FILTERS = [
    { key: "all", label: "Tất cả" },
    { key: "PENDING", label: "Chờ xử lý" },
    { key: "PROCESSING", label: "Đang chi trả" },
    { key: "PAID", label: "Hoàn tất" },
    { key: "REJECTED", label: "Bị từ chối" },
    { key: "CANCELLED", label: "Đã huỷ" },
    { key: "FAILED", label: "Thất bại" },
];
