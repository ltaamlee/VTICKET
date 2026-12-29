import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, X } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { MODAL_OVERLAY_CLASS } from "../../../components/common/Modal";
import BrandLogo from "../../../components/brand/BrandLogo";

function getProfilePathByRole(role) {
    if (role === "ADMIN") return "/admin/profile?tab=info";
    if (role === "ORGANIZER") return "/organizer/profile?tab=info";
    return "/profile?tab=info";
}

/**
 * Modal gợi ý cập nhật thông tin cá nhân (thiết lập username)
 * khi người dùng đăng nhập và chưa có username.
 */
export default function CompleteProfileModal() {
    const { user, isAuthenticated } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [dismissedUserId, setDismissedUserId] = useState(null);

    const isOnProfilePage = location.pathname.endsWith("/profile");
    const isDismissed = Boolean(user?.id && dismissedUserId === user.id);
    const isUserRole = user?.role === "USER";
    const isOpen = Boolean(
        isAuthenticated && isUserRole && !user.username && !isOnProfilePage && !isDismissed
    );

    useEffect(() => {
        if (!isAuthenticated) {
            setDismissedUserId(null);
        }
    }, [isAuthenticated]);

    useEffect(() => {
        if (!isOpen) return undefined;
        window.dispatchEvent(new CustomEvent("vticket:modal", { detail: { open: true } }));
        const onKeyDown = (event) => {
            if (event.key === "Escape") {
                setDismissedUserId(user?.id || null);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.dispatchEvent(new CustomEvent("vticket:modal", { detail: { open: false } }));
        };
    }, [isOpen, user?.id]);

    if (!isOpen) return null;

    const handleDismiss = () => {
        setDismissedUserId(user?.id || null);
    };

    const handleGoToProfile = () => {
        navigate(getProfilePathByRole(user?.role));
    };

    return (
        <div
            className={MODAL_OVERLAY_CLASS}
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) handleDismiss();
            }}
            role="presentation"
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Cập nhật thông tin cá nhân"
                className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white p-7 shadow-2xl ring-1 ring-slate-200/80"
            >
                <button
                    type="button"
                    onClick={handleDismiss}
                    aria-label="Đóng"
                    className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                >
                    <X size={18} />
                </button>

                <div className="flex flex-col items-center text-center">
                    <BrandLogo className="mb-5 justify-center" />

                    <h3 className="text-xl font-bold tracking-tight text-slate-900">
                        Cập nhật thông tin cá nhân
                    </h3>

                    <p className="mt-2.5 text-sm leading-relaxed text-slate-500">
                        Vui lòng cập nhật Thông tin cá nhân để sử dụng đầy đủ các tính năng trên VTicket bạn nhé!.
                    </p>
                </div>

                <div className="mt-7 grid grid-cols-2 gap-3">
                    <button
                        type="button"
                        onClick={handleDismiss}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-800"
                    >
                        Cập nhật sau
                    </button>

                    <button
                        type="button"
                        onClick={handleGoToProfile}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:from-blue-700 hover:to-indigo-700"
                    >
                        Cập nhật ngay
                        <ArrowRight size={16} />
                    </button>
                </div>
            </div>
        </div>
    );
}
