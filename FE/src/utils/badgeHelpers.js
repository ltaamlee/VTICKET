/**
 * Badge meta dùng chung cho vai trò và trạng thái tài khoản.
 * Render qua <StatusBadge status={...} meta={...} /> của components/common/badge/Badge.
 */

export const ROLE_BADGE_META = {
    ADMIN: { label: "Quản trị viên", tone: "purple" },
    ORGANIZER: { label: "Ban tổ chức", tone: "info" },
    USER: { label: "Người dùng", tone: "warning" },
};

export const USER_STATUS_META = {
    ACTIVE: { label: "Đang hoạt động", tone: "success" },
    INACTIVE: { label: "Ngừng hoạt động", tone: "warning" },
    BANNED: { label: "Đã bị khóa", tone: "danger" },
};

export function getRoleBadge(role) {
    return ROLE_BADGE_META[role] || { label: role || "Chưa xác định", tone: "neutral" };
}

export function getStatusBadge(status) {
    return USER_STATUS_META[status] || { label: status || "Chưa xác định", tone: "neutral" };
}
