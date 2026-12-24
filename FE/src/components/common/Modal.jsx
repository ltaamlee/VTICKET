import { useEffect } from "react";
import { X } from "lucide-react";

/** Overlay dùng chung cho mọi modal: cùng màu, cùng mức blur, căn giữa. */
export const MODAL_OVERLAY_CLASS =
    "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]";

const SIZES = {
    sm: "max-w-md",
    md: "max-w-xl",
    lg: "max-w-3xl",
    xl: "max-w-5xl",
};

/**
 * Modal - Dialog dùng chung, hiển thị ở chính giữa màn hình.
 *
 * @param isOpen   Hiện/ẩn modal.
 * @param onClose  Gọi khi bấm X, click backdrop hoặc phím Escape.
 * @param title    Tiêu đề (bắt buộc để có ngữ cảnh).
 * @param icon     Icon hiển thị cạnh tiêu đề.
 * @param footer   Nội dung chân modal (thường là nút hành động).
 * @param size     sm | md | lg | xl (mặc định md).
 */
export default function Modal({
    isOpen,
    onClose,
    title,
    icon: Icon,
    iconClassName = "bg-blue-50 text-blue-600",
    children,
    footer,
    size = "md",
    className = "",
}) {
    useEffect(() => {
        if (!isOpen) return undefined;
        window.dispatchEvent(new CustomEvent("vticket:modal", { detail: { open: true } }));
        const onKeyDown = (event) => {
            if (event.key === "Escape") onClose?.();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.dispatchEvent(new CustomEvent("vticket:modal", { detail: { open: false } }));
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className={MODAL_OVERLAY_CLASS}
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose?.();
            }}
            role="presentation"
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className={`w-full overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 ${SIZES[size] || SIZES.md} ${className}`}
            >
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
                    <div className="flex min-w-0 items-center gap-3">
                        {Icon && (
                            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconClassName}`}>
                                <Icon size={20} />
                            </span>
                        )}
                        <h3 className="truncate text-xl font-bold text-slate-900">
                            {title}
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                        aria-label="Đóng"
                    >
                        <X size={22} />
                    </button>
                </div>

                <div className="max-h-[70vh] overflow-y-auto px-6 py-6">
                    {children}
                </div>

                {footer && (
                    <div className="border-t border-slate-100 px-6 py-5">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}
