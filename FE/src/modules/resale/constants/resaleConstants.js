import { formatDateTime } from "../../../utils/date";

export const RESALE_STATUS = {
    AVAILABLE: {
        label: "Đang bán",
        tone: "success",
    },
    RESERVED: {
        label: "Đang giữ",
        tone: "warning",
    },
    RESERVED: {
        label: "Đang giữ vé",
        tone: "warning",
    },
    SOLD: {
        label: "Đã bán",
        tone: "neutral",
    },
    CANCELLED: {
        label: "Đã hủy",
        tone: "rose",
    },
    EXPIRED: {
        label: "Đã hết hạn",
        tone: "rose",
    },
};

export const RESALE_STATUS_TABS = [
    { key: "all", label: "Tất cả" },
    { key: "AVAILABLE", label: "Đang bán" },
    { key: "SOLD", label: "Đã bán" },
    { key: "CANCELLED", label: "Đã hủy" },
];

export const RESALE_MAX_PRICE = 1_000_000_000;

export function getResaleStatus(status) {
    return (
        RESALE_STATUS[status] || {
            label: status ? `Trạng thái: ${status}` : "Không rõ",
            tone: "neutral",
        }
    );
}

/**
 * Lấy thời điểm diễn ra của vé (ưu tiên suất diễn, sau đó tới sự kiện).
 */
export function getResaleEventDate(listing) {
    const ticket = listing?.ticket;
    const session = ticket?.ticketType?.session;
    const event = ticket?.event;

    if (session?.startAt) return new Date(session.startAt);
    if (event?.startAt) return new Date(event.startAt);
    return null;
}

/**
 * So sánh giá bán lại với giá gốc để hiển thị mức chênh lệch.
 */
export function getResalePriceDiff(listing) {
    const originalPrice = Number(listing?.ticket?.ticketType?.price);
    const resalePrice = Number(listing?.price);

    if (!Number.isFinite(originalPrice) || originalPrice <= 0) return null;
    if (!Number.isFinite(resalePrice)) return null;

    const diff = resalePrice - originalPrice;
    const percent = Math.round((diff / originalPrice) * 100);

    return { diff, percent, isCheaper: diff < 0 };
}

export { formatPrice as formatResalePrice } from "../../../utils/formatCurrency";

/**
 * Mỗi tin đăng bán lại gắn với đúng 1 vé (ReSale.ticketId là unique).
 * Vẫn ưu tiên field quantity nếu BE sau này trả về, để FE không phải sửa lại.
 */
export function getResaleQuantity(listing) {
    const value = Number(listing?.quantity ?? listing?.ticket?.quantity);
    return Number.isFinite(value) && value > 0 ? value : 1;
}

export { formatDateTime as formatResaleDateTime };
