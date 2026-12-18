import { useState } from "react";
import { Tag, Image as ImageIcon, ZoomIn } from "lucide-react";

import FormPanel, {
    FORM_PANEL_INPUT_CLASS,
    FORM_PANEL_LABEL_CLASS,
} from "../../../../components/common/form/FormPanel";
import ImagePreviewModal from "../../../../components/common/ImagePreviewModal";

const READONLY_INPUT_CLASS = `${FORM_PANEL_INPUT_CLASS} bg-gray-50 text-gray-800`;

function CategoryDetailModal({ category, onClose }) {
    const [previewOpen, setPreviewOpen] = useState(false);

    if (!category) return null;

    const formattedDate = category.createdAt
        ? new Date(category.createdAt).toLocaleString("vi-VN", {
              dateStyle: "medium",
              timeStyle: "short",
          })
        : "Không xác định";

    return (
        <>
            <FormPanel
                icon={Tag}
                title="Chi tiết danh mục"
                subtitle={category.name || category.slug || undefined}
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
                    <label className={FORM_PANEL_LABEL_CLASS}>Tên danh mục</label>
                    <input
                        value={category.name || ""}
                        readOnly
                        className={READONLY_INPUT_CLASS}
                        placeholder="Chưa có tên"
                    />
                </div>

                <div>
                    <label className={FORM_PANEL_LABEL_CLASS}>Slug</label>
                    <input
                        value={category.slug || ""}
                        readOnly
                        className={READONLY_INPUT_CLASS}
                        placeholder="Chưa có slug"
                    />
                </div>

                <div>
                    <label className={FORM_PANEL_LABEL_CLASS}>Ảnh danh mục</label>
                    {category.thumbnailUrl ? (
                        <button
                            type="button"
                            onClick={() => setPreviewOpen(true)}
                            className="group relative block w-full overflow-hidden rounded-xl border border-gray-200"
                            title="Nhấn để xem ảnh"
                        >
                            <div className="flex aspect-square max-h-64 w-full items-center justify-center bg-gray-50">
                                <img
                                    src={category.thumbnailUrl}
                                    alt={category.name || "Ảnh danh mục"}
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
                        <div className="flex aspect-square max-h-64 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 text-gray-400">
                            <ImageIcon size={28} />
                            <span className="text-xs">Chưa có ảnh</span>
                        </div>
                    )}
                </div>

                <div>
                    <label className={FORM_PANEL_LABEL_CLASS}>Ngày tạo</label>
                    <input
                        value={formattedDate}
                        readOnly
                        className={READONLY_INPUT_CLASS}
                    />
                </div>
            </FormPanel>

            <ImagePreviewModal
                isOpen={previewOpen}
                src={{ url: category.thumbnailUrl, title: category.name || "Ảnh danh mục" }}
                onClose={() => setPreviewOpen(false)}
            />
        </>
    );
}

export default CategoryDetailModal;
