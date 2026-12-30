export { formatVND } from "../../../utils/formatCurrency";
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
    { key: "WALLET_TOPUP", label: "Nạp tiền", roles: ["USER"] },
    { key: "WALLET_PAYMENT", label: "Mua vé bằng ví", roles: ["USER"] },
    { key: "REFUND", label: "Hoàn tiền vé", roles: ["USER"] },
    { key: "RESALE_SALE", label: "Tiền thu Resale", roles: ["USER"] },
    { key: "EVENT_REVENUE", label: "Doanh thu sự kiện", roles: ["ORGANIZER", "ADMIN"] },
    { key: "PLATFORM_FEE", label: "Phí sàn", roles: ["ADMIN"] },
    { key: "WITHDRAW", label: "Rút tiền" },
    { key: "WITHDRAW_REFUND", label: "Hoàn tiền rút", roles: ["ORGANIZER", "ADMIN"] },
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
];

// Giao dịch ví hệ thống (admin): chỉ nạp / thanh toán / hoàn tiền / rút tiền.
export const PLATFORM_WALLET_TX_FILTERS = [
    { key: "all", label: "Tất cả" },
    { key: "WALLET_TOPUP", label: "Nạp tiền" },
    { key: "REFUND", label: "Hoàn tiền" },
    { key: "WITHDRAW", label: "Rút tiền" },
];

export const PLATFORM_WALLET_TX_TYPES = PLATFORM_WALLET_TX_FILTERS
    .map((item) => item.key)
    .filter((key) => key !== "all");
