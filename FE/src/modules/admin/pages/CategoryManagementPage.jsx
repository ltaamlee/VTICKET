import { useState, useEffect } from "react";
import { Plus } from "lucide-react";

import { getCategories } from "../services/categoryService";

import CategoryToolbar from "../categories/components/CategoryToolbar";
import CategoryTable from "../categories/components/CategoryTable";
import CategoryFormPanel from "../categories/modals/CategoryFormPanel";

import Pagination from "../../../components/common/Pagination";
import { useAlert } from "../../../contexts/AlertContext";
import Button from "../../../components/common/button/Button";
import PageHeader from "../../../components/common/PageHeader";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";

function CategoryPage() {
    const pageSize = useDefaultPageSize();
    const [keyword, setKeyword] = useState("");
    const [categories, setCategories] = useState([]);

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    const [showCreateModal, setShowCreateModal] = useState(false);
    const { showAlert: showGlobalAlert } = useAlert();

    const handleRefresh = () => {
        setRefreshKey((prev) => prev + 1);
    };

    const handleKeywordChange = (value) => {
        setKeyword(value);
        setPage(1);
    };

    const handleReset = () => {
        setKeyword("");
        setPage(1);
    };

    const handlePageChange = (newPage) => {
        if (
            newPage >= 1 &&
            newPage <= totalPages &&
            newPage !== page
        ) {
            setPage(newPage);
        }
    };

    const handleAlert = (type, message) => {
        showGlobalAlert(type, message);
    };

    useEffect(() => {
        let cancelled = false;

        async function fetchCategories() {
            setLoading(true);
            setError("");

            try {
                const result = await getCategories({
                    page,
                    keyword,
                    pageSize,
                });

                if (cancelled) return;

                // API trả về: { data: { categories, pagination } }
                setCategories(result.data?.categories || []);
                setTotalPages(result.data?.pagination?.totalPages || 1);
            } catch (err) {
                if (cancelled) return;

                console.error("Lỗi tải danh sách danh mục:", err);

                setError(
                    err.message || "Không thể tải danh sách danh mục"
                );

                setCategories([]);
                setTotalPages(1);
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        fetchCategories();

        return () => {
            cancelled = true;
        };
    }, [page, keyword, refreshKey, pageSize]);

    const handleCreateSuccess = (message) => {
        setShowCreateModal(false);
        handleRefresh();
        handleAlert("success", message);
    };

    return (
        <div className="space-y-6">
            <PageHeader
                title="Quản lý danh mục"
                description="Tổ chức danh mục sự kiện và hình ảnh đại diện hiển thị trên trang chủ."
                actions={
                    <Button
                        variant="primary"
                        onClick={() => setShowCreateModal(true)}
                    >
                        <Plus size={18} />
                        Tạo danh mục
                    </Button>
                }
            />

            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                <CategoryToolbar
                    keyword={keyword}
                    setKeyword={handleKeywordChange}
                    onReset={handleReset}
                    onRefresh={handleRefresh}
                    onAlert={handleAlert}
                />

                {error && (
                    <p className="px-5 py-4 text-sm text-red-600">
                        {error}
                    </p>
                )}

                <CategoryTable
                    categories={categories}
                    loading={loading}
                    currentPage={page}
                    pageSize={pageSize}
                    onRefresh={handleRefresh}
                    onAlert={handleAlert}
                />

                {!loading && !error && (
                    <Pagination
                        page={page}
                        totalPages={totalPages}
                        onPageChange={handlePageChange}
                        onAlert={handleAlert}
                    />
                )}
            </div>

            {showCreateModal && (
                <CategoryFormPanel
                    mode="create"
                    onClose={() => setShowCreateModal(false)}
                    onSuccess={handleCreateSuccess}
                    onAlert={handleAlert}
                />
            )}
        </div>
    );
}

export default CategoryPage;