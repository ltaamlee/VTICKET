import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Ticket } from "lucide-react";

import Pagination from "../../../components/common/Pagination";
import { Alert } from "../../../components/common/Arlet";
import OwnedTicketCard from "../components/OwnedTicketCard";
import TicketDetailModal from "../components/TicketDetailModal";
import { listMyOwnedTickets } from "../../resale/services/resaleService";

const FILTERS = [
    { key: "all", label: "Tất cả" },
    { key: "upcoming", label: "Sắp diễn ra" },
    { key: "ongoing", label: "Đang diễn ra" },
    { key: "ended", label: "Đã kết thúc" },
    { key: "used", label: "Đã check-in" },
];

export default function MyTicketsPage() {
    const [filter, setFilter] = useState("all");
    const [sortBy, setSortBy] = useState("upcoming");    const [page, setPage] = useState(1);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [viewTicket, setViewTicket] = useState(null);

    useEffect(() => {
        let cancelled = false;

        setLoading(true);

        listMyOwnedTickets({ page })
            .then((res) => {
                if (!cancelled) {
                    setData(res.data);
                    setError("");
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(err.message || "Không thể tải danh sách vé");
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [page]);

    const tickets = useMemo(() => data?.tickets || [], [data]);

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
                    return tickets.filter(
                        (t) => t.status === "CHECKED_IN" || t.checkInAt
                    );
                default:
                    return tickets;
            }
        })();

        // Vé đã kết thúc hoặc đã sử dụng luôn xếp cuối, phần còn lại sắp theo lựa chọn.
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
            // Mặc định "Sắp diễn ra": vé gần thời điểm hiện tại nhất lên đầu.
            return startedAt(a) - startedAt(b);
        });
    }, [tickets, filter, sortBy]);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Vé của tôi
                    </h1>
                </div>
            </div>

            {/* Bộ lọc + sắp xếp */}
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

            {error && (
                <Alert variant="error" className="mb-4">
                    {error}
                </Alert>
            )}

            {/* Nội dung */}
            {loading && !data ? (
                <div className="space-y-4">
                    {[0, 1, 2].map((index) => (
                        <div
                            key={index}
                            className="h-36 animate-pulse rounded-lg border border-gray-200 bg-white"
                        />
                    ))}
                </div>
            ) : filteredTickets.length === 0 ? (
                <div className="rounded-xl border border-gray-200 bg-white p-10 text-center shadow-sm">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Ticket className="h-8 w-8" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-gray-900">
                        {filter === "all"
                            ? "Chưa có vé nào"
                            : "Không có vé nào ở trạng thái này"}
                    </h3>
                    <p className="mt-1.5 text-sm text-gray-500">
                        {filter === "all" ? (
                            <>
                                Hãy khám phá các sự kiện đang mở bán và đặt vé
                                ngay.
                            </>
                        ) : (
                            "Thử chuyển sang bộ lọc khác để xem thêm vé của bạn."
                        )}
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

            {/* Modal xem chi tiết vé */}
            {viewTicket && (
                <TicketDetailModal
                    ticket={viewTicket}
                    onClose={() => setViewTicket(null)}
                />
            )}
        </div>
    );
}
