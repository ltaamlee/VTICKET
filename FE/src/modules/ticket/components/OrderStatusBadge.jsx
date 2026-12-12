import { StatusBadge } from "../../../components/common/badge/Badge";

const ORDER_STATUS_META = {
    PAID: { label: "Đã thanh toán", tone: "success" },
    PENDING_PAYMENT: { label: "Chờ thanh toán", tone: "warning" },
    EXPIRED: { label: "Đã hết hạn", tone: "danger" },
    CANCELLED: { label: "Đã hủy", tone: "neutral" },
};

export default function OrderStatusBadge({ status }) {
    return (
        <StatusBadge
            status={status}
            meta={ORDER_STATUS_META}
            variant="outline"
            size="md"
            fallbackLabel={status}
        />
    );
}
