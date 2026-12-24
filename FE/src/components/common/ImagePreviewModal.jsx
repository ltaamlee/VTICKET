import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X, ExternalLink, Image as ImageIcon } from "lucide-react";

import { MODAL_OVERLAY_CLASS } from "./Modal";

/**
 * Reusable modal for zooming and previewing images.
 * @param {boolean} [isOpen] - Optional boolean controlling visibility.
 * @param {string|{url: string, title?: string}} src - Image URL or object containing url and title.
 * @param {string} [title] - Title displayed at the top of the modal.
 * @param {() => void} onClose - Callback when modal is closed.
 */
export default function ImagePreviewModal({ isOpen, src, title, onClose }) {
    const show = isOpen !== undefined ? isOpen : Boolean(src);

    const imageUrl = typeof src === "object" ? src?.url : src;
    const imageTitle = (typeof src === "object" ? src?.title : title) || "Xem ảnh tài liệu";

    // Handle ESC key to close
    useEffect(() => {
        if (!show) return;
        const handleKeyDown = (e) => {
            if (e.key === "Escape") {
                onClose?.();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [show, onClose]);

    if (!show || !imageUrl) return null;

    return createPortal(
        <div
            className={`${MODAL_OVERLAY_CLASS} image-preview-overlay z-[100] animate-in fade-in`}
            onClick={onClose}
        >
            {/* Thanh điều khiển nổi ở trên, không chiếm chỗ của ảnh */}
            <div
                className="absolute inset-x-0 top-0 z-10 flex items-center justify-center px-4 py-3 text-white"
                onClick={(e) => e.stopPropagation()}
            >
                <span className="flex max-w-[60%] items-center gap-2 truncate text-center text-sm font-semibold text-gray-200">
                    <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{imageTitle}</span>
                </span>
                <div className="absolute right-4 flex items-center gap-2">
                    <a
                        href={imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-white/20"
                    >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Mở tab mới</span>
                    </a>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full bg-white/20 p-1.5 text-white backdrop-blur-sm transition hover:bg-white/30"
                        title="Đóng (Esc)"
                        aria-label="Đóng"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>
            </div>

            {/* Center */}
            <img
                src={imageUrl}
                alt={imageTitle}
                onClick={(e) => e.stopPropagation()}
                className="max-h-[88vh] max-w-full rounded-2xl border border-white/10 bg-black/30 object-contain shadow-2xl"
            />
        </div>,
        document.body
    );
}
