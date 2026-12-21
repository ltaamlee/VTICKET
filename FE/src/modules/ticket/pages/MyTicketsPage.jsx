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
    const [page, setPage] = useState(1);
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
    }, [tickets, filter]);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Vé của tôi
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Quản lý các vé đã mua và xem mã QR khi đến cổng check-in.
                    </p>
                </div>
                <Link
                    to="/resales"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 shadow-sm transition hover:border-blue-300 hover:text-blue-600"
                >
                    Sàn vé bán lại
                </Link>
            </div>

            {/* Bộ lọc */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-gray-200 bg-white p-1 shadow-sm">
                {FILTERS.map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        onClick={() => setFilter(item.key)}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                            filter === item.key
                                ? "bg-blue-600 text-white shadow-sm"
                                : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                        }`}
                    >
                        {item.label}
                    </button>
                ))}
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
                            className="h-44 animate-pulse rounded-xl border border-gray-200 bg-white"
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
