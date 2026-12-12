import { Clock, CheckCircle2, XCircle } from "lucide-react";

/**
 * Trạng thái hồ sơ đăng ký Ban tổ chức.
 * Render qua <StatusBadge status={...} meta={ORGANIZER_REQUEST_STATUS_META} />.
 */
export const ORGANIZER_REQUEST_STATUS_META = {
    PENDING: { label: "Chờ xét duyệt", tone: "warning", icon: Clock },
    APPROVED: { label: "Đã phê duyệt", tone: "success", icon: CheckCircle2 },
    REJECTED: { label: "Đã từ chối", tone: "danger", icon: XCircle },
    CANCELLED: { label: "Đã hủy", tone: "neutral" },
};
