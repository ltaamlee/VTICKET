import { useState } from "react";
import { User, ZoomIn } from "lucide-react";

import FormPanel, {
    FORM_PANEL_INPUT_CLASS,
    FORM_PANEL_LABEL_CLASS,
} from "../../../../components/common/form/FormPanel";
import ImagePreviewModal from "../../../../components/common/ImagePreviewModal";
import Badge from "../../../../components/common/badge/Badge";
import { getRoleBadge, getStatusBadge } from "../../../../utils/badgeHelpers";

const READONLY_INPUT_CLASS = `${FORM_PANEL_INPUT_CLASS} bg-gray-50 text-gray-800`;

function UserDetailModal({ user, onClose }) {
    const [previewOpen, setPreviewOpen] = useState(false);

    if (!user) return null;

    const formattedDate = user.createdAt
        ? new Date(user.createdAt).toLocaleString("vi-VN", {
              dateStyle: "medium",
              timeStyle: "short",
          })
        : "Không xác định";

    const roleName = user.role?.roleName || user.role || "Chưa xác định";
    const roleBadge = getRoleBadge(roleName);
    const statusBadge = getStatusBadge(user.status);
    const displayName =
        user.profile?.fullName ||
        user.organizerProfile?.organizationName ||
        user.username ||
        "Chưa cập nhật tên";
    const usernameText = user.username || "Chưa cập nhật";

    // Avatar cá nhân, nếu chưa có thì dùng logo Ban tổ chức.
    const avatarUrl =
        user.profile?.avatar || user.organizerProfile?.logo || "";

    return (
        <>
            <FormPanel
                icon={User}
                title="Chi tiết tài khoản"
                onClose={onClose}
                onSubmit={onClose}
                footer={
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                    >
                        Đóng
                    </button>
                }
            >
                <div>
                    <label className={FORM_PANEL_LABEL_CLASS}>Ảnh đại diện</label>
                    {avatarUrl ? (
                        <button
                            type="button"
                            onClick={() => setPreviewOpen(true)}
                            className="group relative block overflow-hidden rounded-xl border border-gray-200"
                            title="Nhấn để xem ảnh"
                        >
                            <div className="flex h-40 w-full items-center justify-center bg-gray-50">
                                <img
                                    src={avatarUrl}
                                    alt={displayName}
                                    className="h-full w-full object-contain"
                                />
                            </div>

                            <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
                                <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/60 px-3 py-1.5 text-xs font-medium backdrop-blur-sm">
                                    <ZoomIn size={14} />
                                    Xem ảnh
                                </span>
                            </span>
                        </button>
                    ) : (
                        <div className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 text-gray-400">
                            <User size={32} />
                            <span className="text-xs">Chưa có ảnh đại diện</span>
                        </div>
                    )}
                </div>

                <div>
                    <label className={FORM_PANEL_LABEL_CLASS}>Họ tên</label>
                    <input
                        value={
                            user.profile?.fullName ||
                            user.organizerProfile?.organizationName ||
                            "Chưa cập nhật"
                        }
                        readOnly
                        className={READONLY_INPUT_CLASS}
                    />
                </div>

                <div>
                    <label className={FORM_PANEL_LABEL_CLASS}>
                        Tên tài khoản (Username)
                    </label>
                    <input
                        value={usernameText}
                        readOnly
                        className={READONLY_INPUT_CLASS}
                    />
                </div>

                <div>
                    <label className={FORM_PANEL_LABEL_CLASS}>Email</label>
                    <input value={user.email || ""} readOnly className={READONLY_INPUT_CLASS} />
                </div>

                <div>
                    <label className={FORM_PANEL_LABEL_CLASS}>Vai trò</label>
                    <div className={`${READONLY_INPUT_CLASS} flex items-center`}>
                        <Badge tone={roleBadge.tone}>{roleBadge.label}</Badge>
                    </div>
                </div>

                <div>
                    <label className={FORM_PANEL_LABEL_CLASS}>Trạng thái</label>
                    <div className={`${READONLY_INPUT_CLASS} flex items-center`}>
                        <Badge tone={statusBadge.tone}>{statusBadge.label}</Badge>
                    </div>
                </div>

                <div>
                    <label className={FORM_PANEL_LABEL_CLASS}>Xác thực email</label>
                    <input
                        value={user.isVerified ? "Đã xác thực" : "Chưa xác thực"}
                        readOnly
                        className={READONLY_INPUT_CLASS}
                    />
                </div>

                <div>
                    <label className={FORM_PANEL_LABEL_CLASS}>Ngày tạo</label>
                    <input value={formattedDate} readOnly className={READONLY_INPUT_CLASS} />
                </div>
            </FormPanel>

            <ImagePreviewModal
                isOpen={previewOpen}
                src={{ url: avatarUrl, title: displayName }}
                onClose={() => setPreviewOpen(false)}
            />
        </>
    );
}

export default UserDetailModal;
