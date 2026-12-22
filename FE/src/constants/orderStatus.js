export const ORDER_STATUS_META = {
    PENDING_PAYMENT: { label: "Chờ thanh toán", tone: "warning" },
    PAID: { label: "Đã thanh toán", tone: "success" },
    EXPIRED: { label: "Hết hạn", tone: "neutral" },
    CANCELLED: { label: "Đã hủy", tone: "danger" },
    REFUNDED: { label: "Đã hoàn tiền", tone: "indigo" },
};

export const PAYMENT_STATUS_META = {
    PENDING: { label: "Đang chờ", tone: "warning" },
    SUCCESS: { label: "Thành công", tone: "success" },
    FAILED: { label: "Thất bại", tone: "danger" },
    CANCELLED: { label: "Đã hủy", tone: "danger" },
    REFUNDED: { label: "Đã hoàn tiền", tone: "indigo" },
    REVIEW_REQUIRED: { label: "Cần đối soát", tone: "warning" },
};

export const TICKET_STATUS_META = {
    AVAILABLE: { label: "Có sẵn", tone: "neutral" },
    RESERVED: { label: "Đang giữ", tone: "warning" },
    ISSUED: { label: "Đã phát hành", tone: "info" },
    CHECKED_IN: { label: "Đã check-in", tone: "success" },
    CANCELLED: { label: "Đã hủy", tone: "danger" },
    REFUNDED: { label: "Đã hoàn tiền", tone: "indigo" },
    EXPIRED: { label: "Hết hạn", tone: "neutral" },
};

export const PAYMENT_METHOD_LABELS = {
    PAYOS: "PayOS",
    SEPAY: "SePay",
    WALLET: "Ví VTicket",
    MOMO: "MoMo",
    VNPAY: "VNPay",
    ZALOPAY: "ZaloPay",
    CASH: "Tiền mặt",
};
