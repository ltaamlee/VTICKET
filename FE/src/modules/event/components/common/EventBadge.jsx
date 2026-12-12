import { Clock, CheckCircle2, XCircle, AlertCircle } from "lucide-react";

import Badge from "../../../../components/common/badge/Badge";

/**
 * EventBadge - Hiển thị trạng thái bán vé của sự kiện.
 * Chỉ khai báo nhãn/tone, phần hiển thị dùng chung `Badge`.
 */
const EVENT_TICKET_STATUS_META = {
    UNANNOUNCED: { label: "Chưa công bố mở bán", tone: "neutral", icon: Clock },
    SELLING: { label: "Đang mở bán", tone: "success", dot: true },
    UPCOMING: { label: "Sắp mở bán", tone: "info", icon: Clock },
    SOLD_OUT: { label: "Hết vé", tone: "danger", icon: XCircle },
    ENDED: { label: "Đã kết thúc", tone: "neutral", icon: AlertCircle },
};

const SIZE_MAP = { sm: "sm", md: "sm", lg: "md" };

export default function EventBadge({ status, size = "md" }) {
    const meta = EVENT_TICKET_STATUS_META[status] || {
        label: "Sự kiện",
        tone: "neutral",
        icon: CheckCircle2,
    };

    return (
        <Badge
            tone={meta.tone}
            size={SIZE_MAP[size] || "sm"}
            icon={meta.icon}
            dot={meta.dot}
            dotClassName={meta.dot ? "bg-emerald-500 animate-pulse" : undefined}
            ring
        >
            {meta.label}
        </Badge>
    );
}
