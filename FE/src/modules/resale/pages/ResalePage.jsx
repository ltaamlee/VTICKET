import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Repeat2 } from "lucide-react";

import Header from "../../../layout/Header";
import Footer from "../../../layout/Footer";
import Pagination from "../../../components/common/Pagination";
import ResaleEventCard from "../components/ResaleEventCard";
import EventFilterBar from "../../event/components/list/EventFilterBar";
import SellTicketModal from "../components/SellTicketModal";
import { listResaleEvents } from "../services/resaleService";
import { getCategories } from "../../event/services/eventService";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";
import { useAuth } from "../../../contexts/AuthContext";
import { useAlert } from "../../../contexts/AlertContext";

/**
 * ResalePage - Sàn vé bán lại.
 *
 * Bố cục giống trang /events: sidebar bộ lọc nâng cao bên trái, thanh danh mục
 * + sắp xếp, tag bộ lọc đang áp dụng và lưới card sự kiện có vé bán lại.
 */
const ResalePage = () => {
    const PAGE_SIZE = useDefaultPageSize();
    const [searchParams, setSearchParams] = useSearchParams();
    const { isAuthenticated } = useAuth();
    const { showAlert } = useAlert();
    const [sellOpen, setSellOpen] = useState(false);

    // Bộ lọc đọc từ URL (giống trang sự kiện)
    const keyword = searchParams.get("keyword") || "";
    const categoryId = searchParams.get("categoryId") || "";
    const location = searchParams.get("location") || "";
    const timeFrame = searchParams.get("timeFrame") || "";
    const startDate = searchParams.get("startDate") || "";
    const endDate = searchParams.get("endDate") || "";
    const minPrice = searchParams.get("minPrice") || "";
    const maxPrice = searchParams.get("maxPrice") || "";
    const sortParam = searchParams.get("sort") || "startAt_asc";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);

    const [sortBy, sortOrder] = sortParam.split("_");

    const [categories, setCategories] = useState([]);
    const [events, setEvents] = useState([]);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        pageSize: PAGE_SIZE,
        total: 0,
        totalPages: 0,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const updateSearchParams = useCallback(
        (updates) => {
            const nextParams = new URLSearchParams(searchParams);

            Object.entries(updates).forEach(([key, value]) => {
                if (
                    value === "" ||
                    value === null ||
                    value === undefined ||
                    value === false
                ) {
                    nextParams.delete(key);
                } else {
                    nextParams.set(key, String(value));
                }
            });

            setSearchParams(nextParams);
        },
        [searchParams, setSearchParams]
    );

    const handleFilterChange = (key, value) =>
        updateSearchParams({ [key]: value, page: "" });

    const handleResetFilters = () => setSearchParams({});

    // Danh mục cho thanh chọn nhanh
    useEffect(() => {
        let isMounted = true;

        getCategories()
            .then((res) => {
                if (!isMounted) return;
                if (res.data?.categories) setCategories(res.data.categories);
                else if (Array.isArray(res.data)) setCategories(res.data);
            })
            .catch(() => {});

        return () => {
            isMounted = false;
        };
    }, []);

    // Tải sự kiện có vé bán lại mỗi khi bộ lọc thay đổi
    useEffect(() => {
        let isMounted = true;

        const fetchEvents = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await listResaleEvents({
                    page,
                    pageSize: PAGE_SIZE,
                    keyword,
                    categoryId,
                    location,
                    timeFrame,
                    startDate,
                    endDate,
                    minPrice,
                    maxPrice,
                    sortBy: sortBy || "startAt",
                    sortOrder: sortOrder || "asc",
                });

                if (!isMounted) return;

                const result = response?.data?.data ?? response?.data ?? {};

                setEvents(result?.events ?? result?.items ?? []);
                setPagination(
                    result?.pagination ?? {
                        currentPage: page,
                        pageSize: PAGE_SIZE,
                        total: 0,
                        totalPages: 0,
                    }
                );
            } catch (err) {
                if (!isMounted) return;

                setError(
                    err?.response?.data?.message ||
                        "Không thể tải danh sách sự kiện bán lại. Vui lòng thử lại."
                );
                setEvents([]);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        fetchEvents();

        return () => {
            isMounted = false;
        };
    }, [
        page,
        keyword,
        categoryId,
        location,
        timeFrame,
        startDate,
        endDate,
        minPrice,
        maxPrice,
        sortBy,
        sortOrder,
        PAGE_SIZE,
    ]);

    const handlePageChange = (nextPage) => {
        updateSearchParams({ page: nextPage > 1 ? nextPage : "" });
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const total = pagination?.total ?? events.length;

    return (
        <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
            <Header />

            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
                {/* Tiêu đề */}
                <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">
                            Sàn vé bán lại
                        </h1>
                        <p className="mt-1.5 text-sm text-gray-500">
                            Mua lại vé từ người khác hoặc đăng bán vé bạn không dùng tới.
                        </p>
                    </div>

                    {isAuthenticated && (
                        <button
                            type="button"
                            onClick={() => setSellOpen(true)}
                            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                        >
                            <Repeat2 className="h-4 w-4" />
                            Bán vé
                        </button>
                    )}
                </div>

                <div className="flex items-start gap-8">
                    {/* Cột kết quả */}
                    <div className="min-w-0 flex-1">
                        <EventFilterBar
                            categories={categories}
                            selectedCategory={categoryId}
                            onCategoryChange={(catId) =>
                                handleFilterChange("categoryId", catId)
                            }
                            sortBy={sortParam}
                            onSortChange={(val) => handleFilterChange("sort", val)}
                            totalEvents={total}
                        />

                        {error && (
                            <div className="mb-6 rounded-lg border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-700">
                                {error}
                            </div>
                        )}

                        <div className="min-h-[300px]">
                            {loading ? (
                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                                    {[0, 1, 2, 3, 4, 5].map((index) => (
                                        <div
                                            key={index}
                                            className="h-80 animate-pulse rounded-xl border border-gray-200 bg-white"
                                        />
                                    ))}
                                </div>
                            ) : events.length === 0 ? (
                                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white px-4 py-16 text-center">
                                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-blue-500">
                                        <Repeat2 className="h-7 w-7" />
                                    </div>

                                    <h3 className="text-base font-semibold text-gray-900">
                                        Chưa có sự kiện bán lại
                                    </h3>
                                    <p className="mt-1.5 max-w-md text-sm text-gray-500">
                                        Không có sự kiện nào khớp với bộ lọc hiện tại. Thử nới lỏng bộ lọc hoặc quay lại sau nhé.
                                    </p>

                                    <button
                                        type="button"
                                        onClick={handleResetFilters}
                                        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-medium text-white transition hover:bg-blue-700"
                                    >
                                        Xóa tất cả bộ lọc
                                    </button>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                                    {events.map((event) => (
                                        <ResaleEventCard
                                            key={event.id}
                                            event={event}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>

                        {!loading && !error && (pagination?.totalPages || 0) > 1 && (
                            <div className="mt-10 flex justify-center">
                                <Pagination
                                    page={pagination.currentPage}
                                    totalPages={pagination.totalPages}
                                    onPageChange={handlePageChange}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </main>

            {sellOpen && (
                <SellTicketModal
                    onClose={() => setSellOpen(false)}
                    onSuccess={(message) => {
                        setSellOpen(false);
                        showAlert("success", message);
                    }}
                />
            )}

            <Footer />
        </div>
    );
};

export default ResalePage;
