/**
 * Trạng thái sự kiện dùng chung cho admin / organizer / trang công khai.
 * Mỗi trạng thái chỉ khai báo nhãn + tone, badge được render bởi
 * <StatusBadge status={...} meta={EVENT_STATUS_META} />.
 */
export const EVENT_STATUS_META = {
    DRAFT: { label: "Bản nháp", tone: "neutral" },
    PENDING: { label: "Chờ duyệt", tone: "warning" },
    PENDING_APPROVAL: { label: "Chờ duyệt", tone: "warning" },
    APPROVED: { label: "Đã duyệt", tone: "success" },
    REJECTED: { label: "Bị từ chối", tone: "danger" },
    SUSPENDED: { label: "Tạm ngưng", tone: "orange" },
    CANCELLED: { label: "Đã hủy", tone: "neutral" },
    COMPLETED: { label: "Đã kết thúc", tone: "info" },
};

export function getEventStatusMeta(status) {
    return (
        EVENT_STATUS_META[status] || {
            label: status || "Không xác định",
            tone: "neutral",
        }
    );
}
