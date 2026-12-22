import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Ticket } from "lucide-react";

import Pagination from "../../../components/common/Pagination";
import ConfirmModal from "../../../components/common/ConfirmModal";
import { Alert } from "../../../components/common/Arlet";
import { TableState } from "../../../components/common/table/TableState";
import Toolbar from "../../../components/common/toolbar/Toolbar";
import SelectFilter from "../../../components/common/toolbar/SelectFilter";
import OwnedTicketCard from "../components/OwnedTicketCard";
import TicketDetailModal from "../components/TicketDetailModal";
import {
    cancelResaleListing,
    listMyOwnedTickets,
    listMyPurchases,
    listMyResales,
} from "../../resale/services/resaleService";
import MyListingRow from "../../resale/components/MyListingRow";
import { RESALE_STATUS_OPTIONS } from "../../resale/components/ResaleTable";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";

const FILTERS = [
    { key: "all", label: "Tất cả" },
    { key: "upcoming", label: "Sắp diễn ra" },
    { key: "ongoing", label: "Đang diễn ra" },
    { key: "ended", label: "Đã kết thúc" },
    { key: "used", label: "Đã check-in" },
];

const TABS = [
    { key: "tickets", label: "Vé của tôi" },
    { key: "selling", label: "Tin tôi đăng bán" },
    { key: "bought", label: "Vé đã mua lại" },
];

export default function MyTicketsPage() {
    const PAGE_SIZE = useDefaultPageSize();
    const [searchParams, setSearchParams] = useSearchParams();
    const tabParam = searchParams.get("tab");
    const tab = TABS.some((item) => item.key === tabParam) ? tabParam : "tickets";

    const [filter, setFilter] = useState("all");
    const [sortBy, setSortBy] = useState("upcoming");
    const [resaleStatus, setResaleStatus] = useState("");
    const [page, setPage] = useState(1);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [viewTicket, setViewTicket] = useState(null);
    const [pendingCancel, setPendingCancel] = useState(null);
    const [cancelling, setCancelling] = useState(false);
    const [actionError, setActionError] = useState("");

    const loadTickets = useCallback(async () => {
        const res = await listMyOwnedTickets({ page, pageSize: PAGE_SIZE });
        return res?.data || null;
    }, [page, PAGE_SIZE]);

    const loadResales = useCallback(async () => {
        const res =
            tab === "selling"
                ? await listMyResales({ page, pageSize: PAGE_SIZE, status: resaleStatus })
                : await listMyPurchases({ page, pageSize: PAGE_SIZE });
        return res?.data || null;
    }, [tab, page, PAGE_SIZE, resaleStatus]);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError("");

        const loader = tab === "tickets" ? loadTickets : loadResales;
        loader()
            .then((result) => {
                if (!cancelled) setData(result);
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || "Không thể tải danh sách");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [tab, loadTickets, loadResales]);

    const handleTabChange = (nextTab) => {
        setFilter("all");
        setResaleStatus("");
        setPage(1);
        setData(null);
        setSearchParams(nextTab === "tickets" ? {} : { tab: nextTab });
    };

    const handleCancelListing = async () => {
        if (!pendingCancel) return;
        setCancelling(true);
        setActionError("");
        try {
            await cancelResaleListing(pendingCancel.id);
            setPendingCancel(null);
            const result = await loadResales();
            setData(result);
        } catch (err) {
            setActionError(err.message || "Không thể hủy tin bán lại");
        } finally {
            setCancelling(false);
        }
    };

    const tickets = useMemo(() => data?.tickets || [], [data]);
    const listings = useMemo(() => data?.listings || [], [data]);

    const filteredTickets = useMemo(() => {
        const base = (() => {
            switch (filter) {
                case "upcoming":
                    return tickets.filter((t) => t.eventPhase === "UPCOMING");
                case "ongoing":
                    return tickets.filter((t) => t.eventPhase === "ONGOING");
                case "ended":
                    return tickets.filter((t) => t.eventPhase === "ENDED");
                case "used":
                    return tickets.filter((t) => t.status === "CHECKED_IN" || t.checkInAt);
                default:
                    return tickets;
            }
        })();

        const startedAt = (ticket) => {
            const value = ticket.ticketType?.session?.startAt || ticket.event?.startAt;
            const time = value ? new Date(value).getTime() : Number.MAX_SAFE_INTEGER;
            return Number.isNaN(time) ? Number.MAX_SAFE_INTEGER : time;
        };
        const isInactive = (ticket) =>
            ticket.eventPhase === "ENDED" ||
            ticket.status === "CHECKED_IN" ||
            Boolean(ticket.checkInAt);

        return [...base].sort((a, b) => {
            const inactiveDiff = Number(isInactive(a)) - Number(isInactive(b));
            if (inactiveDiff !== 0) return inactiveDiff;
            if (sortBy === "newest") return startedAt(b) - startedAt(a);
            if (sortBy === "name") {
                return (a.event?.name || "").localeCompare(b.event?.name || "", "vi");
            }
            return startedAt(a) - startedAt(b);
        });
    }, [tickets, filter, sortBy]);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Vé của tôi</h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Quản lý vé đang sở hữu, tin đang bán và vé đã mua lại tại một nơi.
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-1 border-b border-gray-200">
                {TABS.map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        onClick={() => handleTabChange(item.key)}
                        className={`px-3 py-2 text-sm font-semibold transition ${
                            tab === item.key
                                ? "border-b-2 border-blue-600 text-blue-600"
                                : "text-gray-500 hover:text-gray-900"
                        }`}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            {tab === "tickets" ? (
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-2">
                    <div className="flex flex-wrap items-center gap-1">
                        {FILTERS.map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => setFilter(item.key)}
                                className={`px-3 py-1.5 text-xs font-semibold transition ${
                                    filter === item.key
                                        ? "border-b-2 border-blue-600 text-blue-600"
                                        : "text-gray-500 hover:text-gray-900"
                                }`}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                    <label className="flex items-center gap-2 text-xs text-gray-500">
                        Sắp xếp
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 outline-none transition focus:border-blue-500"
                        >
                            <option value="upcoming">Sắp diễn ra</option>
                            <option value="newest">Mới nhất</option>
                            <option value="name">Tên (A-Z)</option>
                        </select>
                    </label>
                </div>
            ) : (
                tab === "selling" && (
                    <Toolbar
                        onReset={() => {
                            setResaleStatus("");
                            setPage(1);
                        }}
                    >
                        <SelectFilter
                            value={resaleStatus}
                            onChange={(value) => {
                                setResaleStatus(value);
                                setPage(1);
                            }}
                            placeholder="Tất cả trạng thái"
                            options={RESALE_STATUS_OPTIONS}
                        />
                    </Toolbar>
                )
            )}

            {error && <Alert variant="error">{error}</Alert>}
            {actionError && <Alert variant="error">{actionError}</Alert>}

            {loading && !data ? (
                <div className="space-y-4">
                    {[0, 1, 2].map((index) => (
                        <div
                            key={index}
                            className="h-36 animate-pulse rounded-lg border border-gray-200 bg-white"
                        />
                    ))}
                </div>
            ) : tab === "tickets" ? (
                filteredTickets.length === 0 ? (
                    <div className="rounded-xl border border-gray-200 bg-white p-10 text-center shadow-sm">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                            <Ticket className="h-8 w-8" />
                        </div>
                        <h3 className="mt-4 text-base font-bold text-gray-900">
                            {filter === "all" ? "Chưa có vé nào" : "Không có vé nào ở trạng thái này"}
                        </h3>
                        <p className="mt-1.5 text-sm text-gray-500">
                            {filter === "all"
                                ? "Hãy khám phá các sự kiện đang mở bán và đặt vé ngay."
                                : "Thử chuyển sang bộ lọc khác để xem thêm vé của bạn."}
                        </p>
                        {filter === "all" && (
                            <Link
                                to="/events"
                                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
                            >
                                Khám phá sự kiện
                            </Link>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredTickets.map((ticket) => (
                            <OwnedTicketCard
                                key={ticket.id}
                                ticket={ticket}
                                onView={setViewTicket}
                            />
                        ))}
                    </div>
                )
            ) : listings.length === 0 ? (
                <div className="rounded-xl border border-gray-200 bg-white">
                    <TableState
                        state="empty"
                        title={tab === "selling" ? "Bạn chưa đăng bán vé nào" : "Bạn chưa mua lại vé nào"}
                        description={
                            tab === "selling"
                                ? "Vào sàn vé bán lại để đăng bán vé bạn đang sở hữu."
                                : "Các vé mua lại thành công sẽ xuất hiện tại đây."
                        }
                    />
                </div>
            ) : (
                <div className="space-y-3">
                    {listings.map((listing) => (
                        <MyListingRow
                            key={listing.id}
                            listing={listing}
                            mode={tab}
                            onCancel={setPendingCancel}
                            cancelling={cancelling && pendingCancel?.id === listing.id}
                        />
                    ))}
                </div>
            )}

            {data && data.pagination?.totalPages > 1 && (
                <div className="mt-6">
                    <Pagination
                        page={page}
                        totalPages={data.pagination.totalPages || 1}
                        onPageChange={setPage}
                    />
                </div>
            )}

            {viewTicket && (
                <TicketDetailModal ticket={viewTicket} onClose={() => setViewTicket(null)} />
            )}

            <ConfirmModal
                isOpen={Boolean(pendingCancel)}
                onClose={() => setPendingCancel(null)}
                onConfirm={handleCancelListing}
                title="Hủy tin bán vé"
                message={`Bạn có chắc muốn hủy tin bán "${pendingCancel?.ticket?.event?.name || "sự kiện"}"?`}
                description="Vé sẽ được trả về trạng thái có thể sử dụng sau khi hủy tin."
                variant="danger"
                confirmText="Hủy tin"
                loading={cancelling}
            />
        </div>
    );
}
