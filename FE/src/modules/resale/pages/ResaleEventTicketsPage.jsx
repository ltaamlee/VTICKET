import { useEffect, useState, useCallback } from "react";
import { useNavigate, useParams, useSearchParams, Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, Calendar, Check, ChevronDown, MapPin, Share2, SlidersHorizontal, Ticket, X } from "lucide-react";

import Header from "../../../layout/Header";
import Footer from "../../../layout/Footer";
import Pagination from "../../../components/common/Pagination";
import ResaleCard from "../components/ResaleCard";
import ResalePurchaseConfirmModal from "../components/ResalePurchaseConfirmModal";
import { getEventDetail } from "../../event/services/eventService";
import { listResaleListings, purchaseResaleListing } from "../services/resaleService";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";
import { useAuth } from "../../../contexts/AuthContext";
import { useAlert } from "../../../contexts/AlertContext";

function ResaleEventHeader({ event, minPrice }) {
    const [copied, setCopied] = useState(false);

    const handleShare = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch {
            setCopied(false);
        }
    };

    return (
        <section className="bg-slate-100 py-8 sm:py-12">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mb-6 flex items-center justify-between">
                    <Link
                        to="/resales"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:text-blue-600"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Quay lại danh sách sự kiện
                    </Link>
                    <button
                        type="button"
                        onClick={handleShare}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:border-blue-200 hover:text-blue-600"
                    >
                        {copied ? (
                            <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                Đã sao chép
                            </>
                        ) : (
                            <>
                                <Share2 className="h-3.5 w-3.5" />
                                Chia sẻ
                            </>
                        )}
                    </button>
                </div>

                <div className="ticket-shell grid grid-cols-1 items-stretch lg:grid-cols-[minmax(0,1fr)_480px]">
                    <div className="relative aspect-[16/9] min-w-0 overflow-hidden bg-transparent lg:aspect-auto lg:min-h-[360px]">
                        <img
                            src={event.bannerUrl || event.thumbnailUrl}
                            alt={event.name}
                            className="absolute inset-0 h-full w-full object-cover"
                        />
                    </div>

                    <div className="flex min-w-0 flex-col justify-between bg-white p-6 sm:p-8">
                        <div className="space-y-4">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
                                    Đang mở bán
                                </span>
                                {event.category && (
                                    <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600 ring-1 ring-rose-100">
                                        {event.category.name}
                                    </span>
                                )}
                            </div>

                            <h1 className="text-xl font-black uppercase leading-snug tracking-tight text-slate-900 sm:text-2xl">
                                {event.name}
                            </h1>

                            {event.startAt && (
                                <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
                                    <Calendar className="h-4 w-4 shrink-0 text-rose-400" />
                                    <span>
                                        {new Date(event.startAt).toLocaleString("vi-VN", {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                            day: "2-digit",
                                            month: "2-digit",
                                            year: "numeric",
                                        })}
                                    </span>
                                </div>
                            )}

                            {event.location && (
                                <div className="flex items-start gap-2.5 text-sm">
                                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                                    <span className="font-bold text-slate-900">{event.location}</span>
                                </div>
                            )}
                        </div>

                    
                    </div>
                </div>
            </div>
        </section>
    );
}

export default function ResaleEventTicketsPage() {
    const PAGE_SIZE = useDefaultPageSize();
    const { id: eventKey } = useParams();
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const { showAlert } = useAlert();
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
    const [purchasingId, setPurchasingId] = useState(null);
    const [purchaseTarget, setPurchaseTarget] = useState(null);

    const [filterOpen, setFilterOpen] = useState(false);
    const [sortBy, setSortBy] = useState("newest");
    const [zoneId, setZoneId] = useState("");
    const [sessionId, setSessionId] = useState("");
    const [ticketTypeId, setTicketTypeId] = useState("");
    const [saleType, setSaleType] = useState("");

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
        if (!eventKey) return undefined;

        setEventLoading(true);
        getEventDetail(eventKey)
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
    }, [eventKey]);

    // Danh sách vé bán lại của sự kiện.
    // API lọc vé theo id sự kiện, nên chờ thông tin sự kiện được tải xong
    // (URL có thể là slug) rồi mới dùng `event.id`.
    useEffect(() => {
        let isMounted = true;
        const resolvedEventId = event?.id;
        if (!resolvedEventId) return undefined;

        const fetchListings = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await listResaleListings({
                    page,
                    pageSize: PAGE_SIZE,
                    eventId: resolvedEventId,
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
    }, [page, event?.id, PAGE_SIZE]);

    const handlePageChange = (nextPage) => {
        updateSearchParams({ page: nextPage > 1 ? nextPage : "" });
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handlePurchaseClick = (listing) => {
        if (!isAuthenticated) {
            navigate("/login", { state: { from: `/resales/${listing.id}` } });
            return;
        }
        setPurchaseTarget(listing);
    };

    const handlePurchase = async () => {
        const listing = purchaseTarget;
        if (!listing) return;

        setPurchasingId(listing.id);
        try {
            const res = await purchaseResaleListing(listing.id);
            const orderId = res?.data?.id;
            if (!orderId) throw new Error("Không tạo được đơn mua vé bán lại");
            navigate(`/resales/orders/${encodeURIComponent(orderId)}`);
        } catch (err) {
            showAlert("error", err?.message || "Không thể mua vé. Vui lòng thử lại.");
        } finally {
            setPurchasingId(null);
            setPurchaseTarget(null);
        }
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

    const minPrice = listings.length
        ? Math.min(...listings.map((item) => Number(item.price) || 0))
        : null;

    const sessionOptions = Array.from(
        new Map(
            listings
                .map((item) => item.ticket?.ticketType?.session)
                .filter(Boolean)
                .map((session) => [
                    session.id,
                    {
                        id: session.id,
                        label: new Date(session.startAt).toLocaleString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                        }),
                    },
                ])
        ).values()
    );

    const ticketTypeOptions = Array.from(
        new Map(
            listings
                .filter((item) => !sessionId || item.ticket?.ticketType?.session?.id === sessionId)
                .map((item) => item.ticket?.ticketType)
                .filter(Boolean)
                .map((type) => [type.id, { id: type.id, name: type.name || "Vé điện tử" }])
        ).values()
    );

    const zoneOptions = Array.from(
        new Map(
            listings
                .map((item) => item.ticket?.seat?.zone)
                .filter(Boolean)
                .map((zone) => [zone.id, { id: zone.id, name: zone.name || "Khu vực" }])
        ).values()
    );

    const filteredListings = listings
        .filter((item) => {
            if (sessionId && item.ticket?.ticketType?.session?.id !== sessionId) return false;
            if (ticketTypeId && item.ticket?.ticketType?.id !== ticketTypeId) return false;
            if (zoneId && item.ticket?.seat?.zone?.id !== zoneId) return false;
            const hasSeat = Boolean(item.ticket?.seat);
            if (saleType === "single" && !hasSeat) return false;
            if (saleType === "none" && hasSeat) return false;
            return true;
        })
        .sort((a, b) => {
            if (sortBy === "price-asc") return (Number(a.price) || 0) - (Number(b.price) || 0);
            if (sortBy === "price-desc") return (Number(b.price) || 0) - (Number(a.price) || 0);
            return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        });

    const hasActiveFilter = Boolean(sessionId || ticketTypeId || zoneId || saleType);

    const resetFilters = () => {
        setSortBy("newest");
        setSessionId("");
        setTicketTypeId("");
        setZoneId("");
        setSaleType("");
    };

    return (
        <div className="min-h-screen bg-white flex flex-col">
            <Header />

            <ResaleEventHeader
                event={event}
                minPrice={minPrice}
            />

            <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full">
                <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-xl font-bold text-slate-900">
                                Danh sách vé bán lại
                            </h2>
                        </div>

                        {!loading && !error && (
                            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-600/20">
                                {filteredListings.length} vé
                            </span>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                        <div className="relative">
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="appearance-none rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-9 text-sm font-medium text-slate-700 outline-none transition hover:border-slate-300 focus:border-blue-500"
                            >
                                <option value="newest">Tin đăng mới nhất</option>
                                <option value="price-asc">Giá từ thấp đến cao</option>
                                <option value="price-desc">Giá từ cao đến thấp</option>
                            </select>
                            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        </div>

                        <div className="relative">
                            <select
                                value={sessionId}
                                onChange={(e) => {
                                    setSessionId(e.target.value);
                                    setTicketTypeId("");
                                }}
                                className="appearance-none rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-9 text-sm font-medium text-slate-700 outline-none transition hover:border-slate-300 focus:border-blue-500"
                            >
                                <option value="">Tất cả suất diễn</option>
                                {sessionOptions.map((session) => (
                                    <option key={session.id} value={session.id}>
                                        {session.label}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        </div>

                        <button
                            type="button"
                            onClick={() => setFilterOpen((open) => !open)}
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300"
                        >
                            <SlidersHorizontal className="h-4 w-4" />
                            Bộ lọc
                            {hasActiveFilter && (
                                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
                                    {[sessionId, ticketTypeId, zoneId, saleType].filter(Boolean).length}
                                </span>
                            )}
                        </button>

                        {hasActiveFilter && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-slate-500 transition hover:text-rose-600"
                            >
                                <X className="h-4 w-4" />
                                Xóa lọc
                            </button>
                        )}
                    </div>

                    {filterOpen && (
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-900/5">
                            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                                <div>
                                    <label className="text-sm font-semibold text-slate-900">Sắp xếp</label>
                                    <div className="mt-3 space-y-2.5">
                                        {[
                                            ["newest", "Tin đăng mới nhất"],
                                            ["price-asc", "Giá từ thấp đến cao"],
                                            ["price-desc", "Giá từ cao đến thấp"],
                                        ].map(([value, label]) => (
                                            <label key={value} className="flex items-center gap-2 text-sm text-slate-600">
                                                <input
                                                    type="radio"
                                                    name="sort"
                                                    checked={sortBy === value}
                                                    onChange={() => setSortBy(value)}
                                                    className="h-4 w-4 accent-blue-600"
                                                />
                                                {label}
                                            </label>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="text-sm font-semibold text-slate-900">Suất diễn</label>
                                    <select
                                        value={sessionId}
                                        onChange={(e) => {
                                            setSessionId(e.target.value);
                                            setTicketTypeId("");
                                        }}
                                        className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500"
                                    >
                                        <option value="">Tất cả suất diễn</option>
                                        {sessionOptions.map((session) => (
                                            <option key={session.id} value={session.id}>
                                                {session.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="text-sm font-semibold text-slate-900">Loại vé</label>
                                    <select
                                        value={ticketTypeId}
                                        disabled={!sessionId && sessionOptions.length > 0}
                                        onChange={(e) => setTicketTypeId(e.target.value)}
                                        className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 disabled:bg-slate-100 disabled:text-slate-400"
                                    >
                                        <option value="">Tất cả</option>
                                        {ticketTypeOptions.map((type) => (
                                            <option key={type.id} value={type.id}>
                                                {type.name}
                                            </option>
                                        ))}
                                    </select>
                                    {!sessionId && sessionOptions.length > 0 && (
                                        <p className="mt-2 text-xs text-slate-400">
                                            Vui lòng chọn suất diễn để lọc loại vé
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="text-sm font-semibold text-slate-900">Hình thức bán</label>
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        {[
                                            ["", "Tất cả"],
                                            ["single", "Bán lẻ"],
                                            ["none", "Không bán lẻ"],
                                        ].map(([value, label]) => (
                                            <button
                                                key={value || "all"}
                                                type="button"
                                                onClick={() => setSaleType(value)}
                                                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                                                    saleType === value
                                                        ? "border-blue-600 bg-blue-600 text-white"
                                                        : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"
                                                }`}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="mt-5 flex justify-end gap-3 border-t border-slate-100 pt-4">
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                                >
                                    Thiết lập lại
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setFilterOpen(false)}
                                    className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
                                >
                                    Áp dụng
                                </button>
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                            {error}
                        </div>
                    )}

                    {loading ? (
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                            {[0, 1, 2, 3, 4].map((index) => (
                                <div
                                    key={index}
                                    className="aspect-square animate-pulse rounded-xl border border-gray-200 bg-white"
                                />
                            ))}
                        </div>
                    ) : filteredListings.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-4 py-16 text-center">
                            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-blue-500">
                                <Ticket className="h-7 w-7" />
                            </div>
                            <h3 className="text-base font-semibold text-gray-900">
                                {hasActiveFilter
                                    ? "Không có tin phù hợp với bộ lọc"
                                    : "Sự kiện này chưa có vé bán lại"}
                            </h3>
                            <p className="mt-1.5 max-w-md text-sm text-gray-500">
                                {hasActiveFilter
                                    ? "Thử thay đổi suất diễn hoặc loại vé để xem thêm tin."
                                    : "Các vé đã được bán hết hoặc chưa có người đăng bán. Hãy quay lại sau nhé."}
                            </p>
                            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                                {hasActiveFilter ? (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-medium text-white transition hover:bg-blue-700"
                                    >
                                        Xóa bộ lọc
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => navigate("/resales")}
                                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-medium text-white transition hover:bg-blue-700"
                                    >
                                        Khám phá sự kiện khác
                                    </button>
                                )}
                                <Link
                                    to="/resales"
                                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 transition hover:text-blue-700"
                                >
                                    Quay lại sàn vé bán lại
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-wrap gap-3">
                            {filteredListings.map((listing) => (
                                <ResaleCard
                                    key={listing.id}
                                    variant="tile"
                                    listing={listing}
                                    showActions
                                    onPurchase={handlePurchaseClick}
                                    busy={purchasingId === listing.id}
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
            </main>

            <ResalePurchaseConfirmModal
                listing={purchaseTarget}
                isOpen={Boolean(purchaseTarget)}
                onClose={() => setPurchaseTarget(null)}
                onConfirm={handlePurchase}
                loading={Boolean(purchasingId)}
            />

            <Footer />
        </div>
    );
}
