import { useEffect, useRef } from "react";
import { X, ExternalLink } from "lucide-react";

import { MODAL_OVERLAY_CLASS } from "./Modal";

/**
 * Reusable modal for zooming and previewing images.

 * @param {boolean} [isOpen] - Optional boolean controlling visibility.
 * @param {string|{url: string, title?: string}} src - Image URL or object containing url and title.
 * @param {string} [title] - Title displayed at the top of the modal.
 * @param {() => void} onClose - Callback when modal is closed.
 */
export default function ImagePreviewModal({ isOpen, src, title, onClose }) {
    const dialogRef = useRef(null);
    const show = isOpen !== undefined ? isOpen : Boolean(src);

    const imageUrl = typeof src === "object" ? src?.url : src;
    const imageTitle = (typeof src === "object" ? src?.title : title) || "Xem ảnh tài liệu";
    const visible = Boolean(show && imageUrl);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (visible) {
            if (!dialog.open) {
                dialog.showModal();
            }
        } else if (dialog.open) {
            dialog.close();
        }
    }, [visible]);

    if (!visible) return null;

    return (
        <dialog
            ref={dialogRef}
            onClose={() => onClose?.()}
            onClick={onClose}
            className="fixed inset-0 m-0 h-screen w-screen max-h-none max-w-none border-0 bg-black/80 p-4 backdrop-blur-md open:flex open:items-center open:justify-center"
        >
            <div
                className="relative mx-auto flex max-h-[90vh] w-full max-w-4xl flex-col items-center justify-center"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Top Control Bar */}
                <div className="mb-3 flex w-full items-center justify-between px-2 text-white">
                    <span className="max-w-md truncate text-sm font-semibold text-gray-200">
                        {imageTitle}
                    </span>
                    <div className="absolute right-2 flex items-center gap-2">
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
                            className="cursor-pointer rounded-full bg-white/20 p-1.5 text-white backdrop-blur-sm transition hover:bg-white/30"
                            title="Đóng (Esc)"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                {/* Image Display */}
                <img
                    src={imageUrl}
                    alt={imageTitle}
                    className="mx-auto max-h-[80vh] max-w-full rounded-2xl border border-white/10 bg-black/30 object-contain shadow-2xl"
                />
            </div>
        </dialog>
    );
}
