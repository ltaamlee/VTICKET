export const ORDER_STATUS_META = {
    PENDING_PAYMENT: { label: "Chờ thanh toán", tone: "warning" },
    PAID: { label: "Đã thanh toán", tone: "success" },
    EXPIRED: { label: "Hết hạn", tone: "neutral" },
    CANCELLED: { label: "Đã hủy", tone: "danger" },
    REFUND_PENDING: { label: "Chờ hoàn tiền", tone: "warning" },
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
    // RESERVED là trạng thái "khóa tạm" dùng chung cho 2 nghiệp vụ nên không
    // dịch cứng 1 nhãn: xem getTicketDisplayStatus() để hiện đúng ngữ cảnh.
    RESERVED: { label: "Đang giữ vé", tone: "warning" },
    ISSUED: { label: "Đã phát hành", tone: "success" },
    CHECKED_IN: { label: "Đã check-in", tone: "success" },
    CANCELLED: { label: "Đã hủy", tone: "danger" },
    REFUNDED: { label: "Đã hoàn tiền", tone: "indigo" },
    EXPIRED: { label: "Hết hạn", tone: "neutral" },
};

export const RESALE_TICKET_STATUS_META = {
    AVAILABLE: { label: "Đang bán lại", tone: "warning" },
    RESERVED: { label: "Đang giữ để bán lại", tone: "warning" },
    SOLD: { label: "Đã bán lại", tone: "indigo" },
    CANCELLED: { label: "Tin bán lại đã hủy", tone: "neutral" },
    EXPIRED: { label: "Tin bán lại hết hạn", tone: "neutral" },
};

/**
 * Trạng thái hiển thị của vé theo NGỮ CẢNH, tránh hiểu lầm chữ "Đang giữ":
 * - RESERVED + có tin bán lại  -> vé bị khóa trên sàn bán lại (chủ vé treo bán,
 *   hoặc người mua đã đặt giữ chờ thanh toán). Đây là lý do hay gặp nhất.
 * - RESERVED + không có tin bán lại -> vé bị giữ chỗ ở luồng mua thường khi
 *   tạo đơn/chờ thanh toán, chưa được phát hành (ISSUED) cho người mua.
 * - ISSUED -> vé đã phát hành, dùng được để check-in.
 *
 * @param {{status?: string, resale?: {status?: string}|null}} ticket
 * @returns {{label: string, tone: string, description?: string}}
 */
export function getTicketDisplayStatus(ticket, { orderStatus } = {}) {
    if (!ticket?.status) return { label: "Không xác định", tone: "neutral" };
    const resaleStatus = ticket.resale?.status;

    if (ticket.status === "RESERVED") {
        // BE đã đồng bộ vé của đơn PAID sang ISSUED (reconcileStuckPaidTickets).
        // Nếu còn RESERVED trên đơn PAID thì đó là vé đang khóa trên sàn bán lại,
        // xử lý ở các nhánh resale bên dưới; không còn nhãn "chờ phát hành".
        void orderStatus;
        if (resaleStatus === "AVAILABLE") {
            return {
                ...RESALE_TICKET_STATUS_META.AVAILABLE,
                description: "Vé đang khóa trên sàn bán lại, hủy tin bán sẽ mở lại QR.",
            };
        }
        if (resaleStatus === "RESERVED") {
            return {
                ...RESALE_TICKET_STATUS_META.RESERVED,
                description: "Một người mua đang giữ vé này chờ hoàn tất thanh toán bán lại.",
            };
        }
        if (resaleStatus === "SOLD") {
            return { ...RESALE_TICKET_STATUS_META.SOLD, description: "Vé đã được chuyển cho người mua trên sàn bán lại." };
        }
        return {
            label: "Đang giữ chỗ",
            tone: "warning",
            description: "Vé đang được giữ trong lúc mua, chưa phát hành chính thức.",
        };
    }

    if (ticket.status === "ISSUED" && resaleStatus && RESALE_TICKET_STATUS_META[resaleStatus]) {
        // Dữ liệu cũ có thể lệch pha ticket/resale: ưu tiên trạng thái tin bán lại.
        return { ...RESALE_TICKET_STATUS_META[resaleStatus] };
    }

    const meta = TICKET_STATUS_META[ticket.status];
    return meta ? { ...meta } : { label: ticket.status, tone: "neutral" };
}

export const PAYMENT_METHOD_LABELS = {
    SEPAY: "SePay",
    WALLET: "Ví VTicket",
    MOMO: "MoMo",
    VNPAY: "VNPay",
    ZALOPAY: "ZaloPay",
    CASH: "Tiền mặt",
};
