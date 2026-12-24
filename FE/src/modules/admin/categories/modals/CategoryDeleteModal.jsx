import { useState } from "react";
import { deleteCategory } from "../../services/categoryService";
import ConfirmModal from "../../../../components/common/ConfirmModal";

function CategoryDeleteModal({ category, onClose, onSuccess, onAlert }) {
    const [loading, setLoading] = useState(false);

    if (!category) return null;

    const eventCount = category?.eventCount ?? category?._count?.events ?? 0;

    const handleDelete = async () => {
        setLoading(true);

        try {
            await deleteCategory(category.id);
            onSuccess?.("Xóa danh mục thành công!");
        } catch (err) {
            const message = err.message || "Xóa danh mục thất bại!";
            // Từ chối xóa (5a/5b): báo lỗi rồi đóng thông báo, quay lại danh sách
            onAlert?.("error", message);
            onClose?.();
        } finally {
            setLoading(false);
        }
    };

    return (
        <ConfirmModal
            isOpen
            onClose={onClose}
            onConfirm={handleDelete}
            title="Xác nhận xóa danh mục"
            message="Bạn có chắc chắn muốn xóa danh mục này không?"
            description={
                <>
                    <div className="space-y-1">
                        <p>
                            Tên danh mục:{" "}
                            <span className="font-semibold text-gray-700">
                                {category.name}
                            </span>
                        </p>
                        <p>
                            Slug:{" "}
                            <span className="font-semibold text-gray-700">
                                {category.slug || "Chưa có slug"}
                            </span>
                        </p>
                        <p>
                            Số sự kiện đang sử dụng:{" "}
                            <span className="font-semibold text-gray-700">
                                {eventCount}
                            </span>
                        </p>
                    </div>
                    <p className="mt-2">
                        Danh mục sẽ bị xóa vĩnh viễn khỏi hệ thống và không thể
                        hiển thị trong danh sách danh mục nữa.
                    </p>
                </>
            }
            variant="danger"
            confirmText="Xác nhận xóa"
            loading={loading}
        />
    );
}

export default CategoryDeleteModal;
