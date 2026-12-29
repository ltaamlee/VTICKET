import { useState } from "react";
import { Tag } from "lucide-react";

import { createCategory, updateCategory } from "../../services/categoryService";
import { uploadEventImage } from "../../../organizer/services/eventService";
import ImageUploader from "../../../organizer/events/ImageUploader";
import FormPanel, {
    FORM_PANEL_INPUT_CLASS,
    FORM_PANEL_LABEL_CLASS,
} from "../../../../components/common/form/FormPanel";
import { useAlert } from "../../../../contexts/AlertContext";
import { generateSlug } from "../../../../utils/generateSlug";

function CategoryFormPanel({
    mode = "create",
    category = null,
    onClose,
    onSuccess,
    onAlert,
}) {
    const { showAlert } = useAlert();
    const isEdit = mode === "edit";
    const [name, setName] = useState(category?.name || "");
    const [slug, setSlug] = useState(category?.slug || "");
    const [thumbnailUrl, setThumbnailUrl] = useState(category?.thumbnailUrl || "");
    const [thumbnailFile, setThumbnailFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [loading, setLoading] = useState(false);

    const notifyError = (message) => {
        if (onAlert) {
            onAlert("error", message);
        } else {
            showAlert("error", message);
        }
    };

    const handleImageSelected = async (file) => {
        setThumbnailFile(file);
        if (!file) return;
        try {
            setUploading(true);
            setError("");
            const res = await uploadEventImage(file, "vticket/categories");
            setThumbnailUrl(res.data?.url || "");
        } catch (err) {
            notifyError(err.message || "Không thể tải ảnh lên.");
            setThumbnailFile(null);
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e) => {
        e?.preventDefault();

        if (!name.trim()) {
            notifyError("Vui lòng nhập tên danh mục.");
            return;
        }

        if (!slug.trim()) {
            notifyError("Vui lòng nhập slug danh mục.");
            return;
        }

        try {
            setLoading(true);

            const payload = {
                name: name.trim(),
                slug: slug.trim(),
                thumbnailUrl: thumbnailUrl.trim() || null,
            };

            if (isEdit) {
                const categoryId = category?.id || category?._id;
                if (!categoryId) {
                    throw new Error("Không tìm thấy mã danh mục cần cập nhật.");
                }
                await updateCategory(categoryId, payload);
            } else {
                await createCategory(payload);
            }

            onSuccess?.(
                isEdit
                    ? "Cập nhật danh mục thành công!"
                    : "Tạo danh mục thành công!"
            );
        } catch (err) {
            notifyError(
                err.message ||
                (isEdit
                    ? "Không thể cập nhật danh mục."
                    : "Không thể tạo danh mục.")
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <FormPanel
            icon={Tag}
            title={isEdit ? "Chỉnh sửa danh mục" : "Tạo danh mục"}
            onClose={onClose}
            onSubmit={handleSubmit}
            noValidate
            submitText={isEdit ? "Lưu thay đổi" : "Tạo danh mục"}
            loading={loading || uploading}
        >
            <div>
                <label className={FORM_PANEL_LABEL_CLASS}>Tên danh mục</label>
                <input
                    value={name}
                    onChange={(e) => {
                        const value = e.target.value;
                        setName(value);
                        setSlug(generateSlug(value));
                    }}
                    placeholder="Ví dụ: Âm nhạc"
                    className={FORM_PANEL_INPUT_CLASS}
                    required
                />
            </div>

            <div>
                <label className={FORM_PANEL_LABEL_CLASS}>Slug</label>
                <input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="Ví dụ: am-nhac"
                    className={FORM_PANEL_INPUT_CLASS}
                    required
                />
            </div>

            <div>
                <ImageUploader
                    title="Ảnh danh mục"
                    ratio="1:1"
                    recommendation="Khuyến nghị: 600 × 600 px"
                    file={thumbnailFile}
                    setFile={handleImageSelected}
                    imageUrl={thumbnailUrl}
                    setImageUrl={setThumbnailUrl}
                    onAlert={onAlert}
                />
                {uploading && (
                    <p className="mt-2 text-xs text-blue-600">Đang tải ảnh lên...</p>
                )}
            </div>
        </FormPanel>
    );
}

export default CategoryFormPanel;
