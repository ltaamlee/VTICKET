import { useEffect, useState, useCallback } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AlertCircle, Ticket } from "lucide-react";

import Header from "../../../layout/Header";
import Footer from "../../../layout/Footer";
import Pagination from "../../../components/common/Pagination";
import ResaleCard from "../components/ResaleCard";
import EventDetailHeader from "../../event/components/detail/EventDetailHeader";
import EventInfoTabs from "../../event/components/detail/EventInfoTabs";
import EventDescription from "../../event/components/detail/EventDescription";
import EventOrganizerCard from "../../event/components/detail/EventOrganizerCard";
import EventBookingSidebar from "../../event/components/detail/EventBookingSidebar";
import { getEventDetail } from "../../event/services/eventService";
import { listResaleListings } from "../services/resaleService";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";

/**
 * ResaleEventTicketsPage - Chi tiết MỘT sự kiện trên sàn vé bán lại.
 *
 * Bố cục giống trang chi tiết sự kiện (/events/:id): header vé, thanh tab,
 * sidebar bên phải; khác ở chỗ tab "vé" hiển thị các card vé đang bán lại.
 */
export default function ResaleEventTicketsPage() {
    const PAGE_SIZE = useDefaultPageSize();
    const { eventId } = useParams();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();

    const page = Math.max(1, Number(searchParams.get("page")) || 1);

    const [event, setEvent] = useState(null);
    const [eventLoading, setEventLoading] = useState(true);
    const [eventError, setEventError] = useState("");

    const [listings, setListings] = useState([]);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        pageSize: PAGE_SIZE,
        total: 0,
        totalPages: 0,
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeTab, setActiveTab] = useState("tickets");

    const updateSearchParams = useCallback(
        (updates) => {
            const nextParams = new URLSearchParams(searchParams);

            Object.entries(updates).forEach(([key, value]) => {
                if (value === "" || value === null || value === undefined) {
                    nextParams.delete(key);
                } else {
                    nextParams.set(key, String(value));
                }
            });

            setSearchParams(nextParams);
        },
        [searchParams, setSearchParams]
    );

    // Thông tin sự kiện (giống trang chi tiết event)
    useEffect(() => {
        let isMounted = true;
        if (!eventId) return undefined;

        setEventLoading(true);
        getEventDetail(eventId)
            .then((res) => {
                if (isMounted) {
                    setEvent(res.data);
                    setEventError("");
                }
            })
            .catch((err) => {
                if (isMounted) {
                    setEventError(
                        err.message || "Không thể tải thông tin sự kiện"
                    );
                }
            })
            .finally(() => {
                if (isMounted) setEventLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [eventId]);

    // Danh sách vé bán lại của sự kiện
    useEffect(() => {
        let isMounted = true;
        if (!eventId) return undefined;

        const fetchListings = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await listResaleListings({
                    page,
                    pageSize: PAGE_SIZE,
                    eventId,
                });

                if (!isMounted) return;

                const result = response?.data?.data ?? response?.data ?? {};
                const items =
                    result?.listings ?? result?.items ?? result?.data ?? [];

                setListings(items);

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
                        "Không thể tải danh sách vé bán lại. Vui lòng thử lại."
                );

                setListings([]);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        fetchListings();

        return () => {
            isMounted = false;
        };
    }, [page, eventId, PAGE_SIZE]);

    const handlePageChange = (nextPage) => {
        updateSearchParams({ page: nextPage > 1 ? nextPage : "" });
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const goToEvent = () => {
        if (event?.id) navigate(`/events/${encodeURIComponent(event.id)}`);
    };

    // --- Trạng thái tải / lỗi ---
    if (eventLoading) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col">
                <Header />
                <div className="flex-1 flex items-center justify-center py-20">
                    <div className="flex flex-col items-center gap-3">
                        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
                        <p className="text-sm font-semibold text-gray-500">
                            Đang tải thông tin sự kiện...
                        </p>
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    if (eventError || !event) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col">
                <Header />
                <div className="flex-1 flex items-center justify-center px-4 py-20">
                    <div className="max-w-md w-full rounded-3xl border border-gray-200 bg-white p-8 text-center shadow-xs">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600 mb-4">
                            <AlertCircle className="h-8 w-8" />
                        </div>
                        <h2 className="text-xl font-bold text-gray-900">
                            Không tìm thấy sự kiện
                        </h2>
                        <p className="mt-2 text-sm text-gray-500">
                            {eventError ||
                                "Sự kiện này không tồn tại hoặc đã bị gỡ khỏi sàn vé bán lại."}
                        </p>
                        <button
                            type="button"
                            onClick={() => navigate("/resales")}
                            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800"
                        >
                            Quay lại sàn vé bán lại
                        </button>
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    const total = pagination?.total ?? listings.length;

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            <Header />

            <EventDetailHeader
                event={event}
                onBuyClick={goToEvent}
                canBuy
            />

            <EventInfoTabs
                activeTab={activeTab}
                onTabChange={setActiveTab}
                hasSeatMap={Boolean(event.seatMap)}
            />

            <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Cột trái: nội dung theo tab */}
                    <div className="lg:col-span-8 space-y-8">
                        {activeTab === "overview" && (
                            <EventDescription
                                description={event.description}
                                contactEmail={event.contactEmail}
                                contactPhone={event.contactPhone}
                            />
                        )}

                        {activeTab === "tickets" && (
                            <div className="space-y-5">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
                                            <Ticket className="h-5 w-5 text-blue-600" />
                                            Vé đang bán lại
                                        </h2>
                                        <p className="mt-1 text-xs text-slate-500">
                                            Vé được người dùng khác đăng bán lại cho
                                            sự kiện này.
                                        </p>
                                    </div>

                                    {!loading && !error && (
                                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-600/20">
                                            {total} vé
                                        </span>
                                    )}
                                </div>

                                {error && (
                                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                                        {error}
                                    </div>
                                )}

                                {loading ? (
                                    <div className="space-y-4">
                                        {[0, 1, 2].map((index) => (
                                            <div
                                                key={index}
                                                className="h-44 animate-pulse rounded-xl border border-gray-200 bg-white"
                                            />
                                        ))}
                                    </div>
                                ) : listings.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-4 py-16 text-center">
                                        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-blue-500">
                                            <Ticket className="h-7 w-7" />
                                        </div>
                                        <h3 className="text-base font-semibold text-gray-900">
                                            Sự kiện này chưa có vé bán lại
                                        </h3>
                                        <p className="mt-1.5 max-w-md text-sm text-gray-500">
                                            Các vé đã được bán hết hoặc chưa có người
                                            đăng bán. Hãy quay lại sau nhé.
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => navigate("/resales")}
                                            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-medium text-white transition hover:bg-blue-700"
                                        >
                                            Khám phá sự kiện khác
                                        </button>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {listings.map((listing) => (
                                            <ResaleCard
                                                key={listing.id}
                                                listing={listing}
                                                showActions
                                            />
                                        ))}
                                    </div>
                                )}

                                {!loading &&
                                    !error &&
                                    (pagination?.totalPages || 0) > 1 && (
                                        <div className="flex justify-center pt-4">
                                            <Pagination
                                                page={pagination.currentPage}
                                                totalPages={pagination.totalPages}
                                                onPageChange={handlePageChange}
                                            />
                                        </div>
                                    )}
                            </div>
                        )}

                        {activeTab === "organizer" && (
                            <EventOrganizerCard organizer={event.organizer} />
                        )}
                    </div>

                    {/* Cột phải: sidebar */}
                    <div className="lg:col-span-4">
                        <EventBookingSidebar
                            event={event}
                            onBuyClick={goToEvent}
                            selectedSession={null}
                            canBuy
                        />
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
