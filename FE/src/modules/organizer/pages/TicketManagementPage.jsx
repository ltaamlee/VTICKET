import { useCallback, useEffect, useState } from "react";
import {
    LoaderCircle,
    Search,
    Ticket,
    X,
} from "lucide-react";

import IconButton from "../../../components/common/button/IconButton";
import { Alert } from "../../../components/common/Arlet";
import Pagination from "../../../components/common/Pagination";
import PageHeader from "../../../components/common/PageHeader";
import { TableStateRow } from "../../../components/common/table/TableState";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";
import { getEvents } from "../services/eventService";
import { getEventTickets, getEventTicketStats, getTicketDetail } from "../services/ticketService";
import { formatVND } from "../../../utils/formatCurrency";

const ticketStatuses = [
    { value: "", label: "Tất cả trạng thái" },
    { value: "ISSUED", label: "Đã phát hành" },
    { value: "CHECKED_IN", label: "Đã check-in" },
    { value: "RESERVED", label: "Đang giữ chỗ" },
    { value: "CANCELLED", label: "Đã hủy" },
    { value: "REFUNDED", label: "Đã hoàn tiền" },
    { value: "EXPIRED", label: "Đã hết hạn" },
    { value: "AVAILABLE", label: "Chưa phát hành" },
];

const statusStyles = {
    ISSUED: "bg-emerald-50 text-emerald-700",
    CHECKED_IN: "bg-indigo-50 text-indigo-700",
    RESERVED: "bg-amber-50 text-amber-700",
    CANCELLED: "bg-rose-50 text-rose-700",
    REFUNDED: "bg-slate-100 text-slate-600",
    EXPIRED: "bg-slate-100 text-slate-600",
    AVAILABLE: "bg-slate-100 text-slate-600",
};

const statusLabels = Object.fromEntries(
    ticketStatuses.filter((status) => status.value).map((status) => [status.value, status.label]),
);

function getTicketOwner(ticket) {
    return ticket?.user?.profile?.fullName || ticket?.user?.email || "Khách hàng";
}

function TicketManagementPage({ eventId: sharedEventId = "", onStatsChange, onLoadingChange } = {}) {
    const TICKET_PAGE_SIZE = useDefaultPageSize();
    const isEmbedded = Boolean(sharedEventId);
    const [events, setEvents] = useState([]);
    const [eventId, setEventId] = useState(sharedEventId);
    const [eventsLoading, setEventsLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [tickets, setTickets] = useState([]);
    const [stats, setStats] = useState(null);
    const [keywordInput, setKeywordInput] = useState("");
    const [keyword, setKeyword] = useState("");
    const [status, setStatus] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [actionError, setActionError] = useState("");
    const [selectedTicketId, setSelectedTicketId] = useState("");
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        if (isEmbedded) return undefined;
        let cancelled = false;

        async function loadEvents() {
            setEventsLoading(true);
            try {
                const firstResponse = await getEvents({ page: 1, pageSize: 100 });
                const firstData = firstResponse.data;
                const firstEvents = firstData?.events;
                if (!Array.isArray(firstEvents)) {
                    throw new Error("Dữ liệu sự kiện trả về không hợp lệ.");
                }

                const totalEventPages = Math.max(1, Number(firstData?.pagination?.totalPages) || 1);
                const remainingPages = await Promise.all(
                    Array.from({ length: totalEventPages - 1 }, (_, index) => getEvents({ page: index + 2, pageSize: 100 })),
                );
                const allEvents = [
                    ...firstEvents,
                    ...remainingPages.flatMap((response) => {
                        const pageEvents = response.data?.events;
                        if (!Array.isArray(pageEvents)) {
                            throw new Error("Dữ liệu sự kiện trả về không hợp lệ.");
                        }
                        return pageEvents;
                    }),
                ];

                if (!cancelled) {
                    setEvents(allEvents);
                    setEventId((current) => current || allEvents[0]?.id || "");
                }
            } catch (requestError) {
                if (!cancelled) {
                    setError(requestError.message || "Không thể tải danh sách sự kiện.");
                }
            } finally {
                if (!cancelled) setEventsLoading(false);
            }
        }

        loadEvents();
        return () => {
            cancelled = true;
        };
    }, [isEmbedded]);

    const loadTickets = useCallback(async () => {
        if (!eventId) {
            return null;
        }

        const [ticketResponse, statsResponse] = await Promise.all([
            getEventTickets(eventId, {
                page,
                pageSize: TICKET_PAGE_SIZE,
                keyword,
                status,
            }),
            getEventTicketStats(eventId),
        ]);
        return {
            tickets: ticketResponse.data?.tickets || [],
            totalPages: ticketResponse.data?.pagination?.totalPages || 1,
            stats: statsResponse.data,
        };
    }, [eventId, page, keyword, status, TICKET_PAGE_SIZE]);

    useEffect(() => {
        if (!onLoadingChange) return;
        onLoadingChange(loading);
    }, [loading, onLoadingChange]);

    useEffect(() => {
        if (!onStatsChange) return;
        onStatsChange(stats);
    }, [stats, onStatsChange]);

    useEffect(() => {
        let cancelled = false;

        loadTickets()
            .then((result) => {
                if (cancelled || !result) return;
                setError("");
                setTickets(result.tickets);
                setTotalPages(result.totalPages);
                setStats(result.stats);
            })
            .catch((requestError) => {
                if (cancelled) return;
                setError(requestError.message || "Không thể tải danh sách vé.");
                setTickets([]);
                setStats(null);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [loadTickets, refreshKey]);

    useEffect(() => {
        if (!selectedTicketId) {
            return undefined;
        }

        let cancelled = false;
        getTicketDetail(selectedTicketId)
            .then((response) => {
                if (!cancelled) setSelectedTicket(response.data);
            })
            .catch((requestError) => {
                if (!cancelled) {
                    setActionError(requestError.message || "Không thể tải thông tin vé.");
                    setSelectedTicketId("");
                }
            })
            .finally(() => {
                if (!cancelled) setDetailLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [selectedTicketId, refreshKey]);

    const handleSearch = (event) => {
        event.preventDefault();
        const nextKeyword = keywordInput.trim();
        if (nextKeyword === keyword && page === 1) return;

        setLoading(true);
        setPage(1);
        setKeyword(nextKeyword);
    };

    const handleEventChange = (nextEventId) => {
        setLoading(true);
        setEventId(nextEventId);
        setPage(1);
        setSelectedTicketId("");
        setActionError("");
        setError("");
    };

    const openTicketDetails = (ticketId) => {
        setSelectedTicket(null);
        setDetailLoading(true);
        setSelectedTicketId(ticketId);
    };

    const selectedEvent = events.find((event) => event.id === eventId);

    return (
        <div className="space-y-6">
            {!isEmbedded && (
                <PageHeader
                    title="Quản lý vé"
                    description="Xem danh sách vé, trạng thái phát hành và check-in theo từng sự kiện."
                    actions={
                        <label className="w-full sm:max-w-sm">
                            <span className="mb-1.5 block text-xs font-semibold text-slate-600">Sự kiện</span>
                            <select
                                value={eventId}
                                onChange={(event) => handleEventChange(event.target.value)}
                                disabled={eventsLoading || !events.length}
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
                            >
                                {events.length ? (
                                    events.map((event) => (
                                        <option key={event.id} value={event.id}>
                                            {event.name}
                                        </option>
                                    ))
                                ) : (
                                    <option value="">
                                        {eventsLoading ? "Đang tải sự kiện..." : "Chưa có sự kiện"}
                                    </option>
                                )}
                            </select>
                        </label>
                    }
                />
            )}

            {error && !eventId && (
                <Alert variant="error">{error}</Alert>
            )}

            {actionError && (
                <Alert variant="error" onClose={() => setActionError("")}>
                    {actionError}
                </Alert>
            )}

            {eventId && (
                <>
                    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
                            {!isEmbedded && (
                                <div className="min-w-0">
                                    <h2 className="truncate font-semibold text-slate-900">
                                        {selectedEvent?.name || "Danh sách vé"}
                                    </h2>
                                    {selectedEvent?.startAt && (
                                        <p className="mt-1 text-xs text-slate-500">
                                            {new Date(selectedEvent.startAt).toLocaleDateString("vi-VN")}
                                        </p>
                                    )}
                                </div>
                            )}
                            <div className="flex flex-col gap-2 sm:flex-row">
                                <form onSubmit={handleSearch} className="flex min-w-0 gap-2">
                                    <div className="relative min-w-0 flex-1 sm:w-64">
                                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                        <input
                                            value={keywordInput}
                                            onChange={(event) => setKeywordInput(event.target.value)}
                                            placeholder="Tìm mã vé..."
                                            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                                    >
                                        Tìm
                                    </button>
                                </form>
                                <select
                                    value={status}
                                    onChange={(event) => {
                                        setLoading(true);
                                        setStatus(event.target.value);
                                        setPage(1);
                                    }}
                                    aria-label="Lọc theo trạng thái vé"
                                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500"
                                >
                                    {ticketStatuses.map((ticketStatus) => (
                                        <option key={ticketStatus.value || "all"} value={ticketStatus.value}>
                                            {ticketStatus.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {error && (
                            <div className="p-4">
                                <Alert variant="error">{error}</Alert>
                            </div>
                        )}

                        <div className="table-shell">
                            <table className="data-table w-full min-w-[760px] table-fixed text-left text-sm">
                                <thead className="text-xs">
                                    <tr>
                                        <th className="w-[6%] px-3 py-3 font-semibold sm:px-4">STT</th>
                                        <th className="w-[16%] px-3 py-3 font-semibold sm:px-4">Mã vé</th>
                                        <th className="w-[24%] px-3 py-3 font-semibold sm:px-4">
                                            Khách hàng
                                        </th>
                                        <th className="hidden w-[14%] px-3 py-3 font-semibold md:table-cell md:px-4">
                                            Loại vé
                                        </th>
                                        <th className="w-[14%] px-3 py-3 font-semibold sm:px-4">
                                            Trạng thái
                                        </th>
                                        <th className="hidden w-[16%] px-3 py-3 font-semibold lg:table-cell lg:px-4">
                                            Chỗ ngồi
                                        </th>
                                        <th className="w-[10%] px-3 py-3 text-right font-semibold sm:px-4">
                                            Chi tiết
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {loading ? (
                                        <tr>
                                            <td colSpan={7} className="px-5 py-12 text-center text-slate-500">
                                                <LoaderCircle className="mx-auto h-5 w-5 animate-spin" />
                                                <span className="mt-2 block">Đang tải vé...</span>
                                            </td>
                                        </tr>
                                    ) : tickets.length ? (
                                        tickets.map((ticket, index) => (
                                            <tr key={ticket.id} className="transition hover:bg-slate-50">
                                                <td className="px-3 py-4 text-slate-500 sm:px-4">
                                                    {(page - 1) * TICKET_PAGE_SIZE + index + 1}
                                                </td>
                                                <td className="truncate px-3 py-4 sm:px-4">
                                                    <button
                                                        type="button"
                                                        onClick={() => openTicketDetails(ticket.id)}
                                                        className="max-w-full truncate font-semibold text-indigo-700 hover:underline"
                                                        title={ticket.ticketCode}
                                                    >
                                                        {ticket.ticketCode}
                                                    </button>
                                                </td>
                                                <td
                                                    className="truncate px-3 py-4 text-slate-700 sm:px-4"
                                                    title={getTicketOwner(ticket)}
                                                >
                                                    {getTicketOwner(ticket)}
                                                </td>
                                                <td className="hidden truncate px-3 py-4 text-slate-700 md:table-cell md:px-4">
                                                    {ticket.ticketType?.name || "—"}
                                                </td>
                                                <td className="px-3 py-4 sm:px-4">
                                                    <span
                                                        className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                            statusStyles[ticket.status] ||
                                                            "bg-slate-100 text-slate-600"
                                                        }`}
                                                    >
                                                        {statusLabels[ticket.status] || "Không xác định"}
                                                    </span>
                                                </td>
                                                <td className="hidden truncate px-3 py-4 text-slate-600 lg:table-cell lg:px-4">
                                                    {ticket.seat
                                                        ? `${ticket.seat.zone?.code || ticket.seat.zone?.name || ""} ${ticket.seat.rowLabel || ""}${ticket.seat.seatNumber || ""}`.trim()
                                                        : "_"}
                                                </td>
                                                <td className="px-3 py-4 text-right sm:px-4">
                                                    <div className="flex justify-end">
                                                        <IconButton
                                                            icon="view"
                                                            variant="view"
                                                            title="Xem chi tiết"
                                                            onClick={() => openTicketDetails(ticket.id)}
                                                        />
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <TableStateRow
                                            colSpan={7}
                                            state="empty"
                                            title="Không tìm thấy vé"
                                            description="Thử thay đổi từ khóa hoặc bộ lọc."
                                        />
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <Pagination
                            page={page}
                            totalPages={totalPages}
                            onPageChange={(nextPage) => {
                                setLoading(true);
                                setPage(nextPage);
                            }}
                        />
                    </section>
                </>
            )}

            {!eventsLoading && !events.length && !error && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                    <Ticket className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-3 font-semibold text-slate-800">Chưa có sự kiện để quản lý vé</p>
                    <p className="mt-1 text-sm text-slate-500">Tạo sự kiện trước để xem danh sách vé.</p>
                </div>
            )}

            {selectedTicketId && (
                <>
                    <button
                        type="button"
                        aria-label="Đóng chi tiết vé"
                        onClick={() => setSelectedTicketId("")}
                        className="ticket-detail-backdrop fixed inset-0 z-50 bg-slate-950/30"
                    />
                    <aside
                        aria-label="Chi tiết vé"
                        className="ticket-detail-panel fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl"
                    >
                        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                            <div className="flex min-w-0 items-center gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                    <Ticket className="h-5 w-5" aria-hidden="true" />
                                </span>
                                <div className="min-w-0">
                                    <h2 className="truncate font-semibold text-slate-900">
                                        Chi tiết vé
                                    </h2>
                                </div>
                            </div>
                            <button
                                type="button"
                                aria-label="Đóng panel"
                                onClick={() => setSelectedTicketId("")}
                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </header>
                        <div className="flex-1 space-y-5 overflow-y-auto p-5">
                            {detailLoading ? (
                                <div className="flex justify-center py-12">
                                    <LoaderCircle className="h-6 w-6 animate-spin text-indigo-600" />
                                </div>
                            ) : selectedTicket ? (
                                <>
                                    <div className="rounded-xl bg-slate-50 p-4">
                                        <p className="font-semibold text-slate-900">
                                            {selectedTicket.event?.name || "—"}
                                        </p>
                                        {selectedTicket.event?.location && (
                                            <p className="mt-1 text-sm text-slate-600">
                                                {selectedTicket.event.location}
                                            </p>
                                        )}
                                        {(selectedTicket.ticketType?.session?.startAt || selectedTicket.event?.startAt) && (
                                            <p className="mt-1 text-sm text-slate-600">
                                                {new Date(
                                                    selectedTicket.ticketType?.session?.startAt || selectedTicket.event.startAt,
                                                ).toLocaleString("vi-VN")}
                                                {(selectedTicket.ticketType?.session?.endAt || selectedTicket.event?.endAt) && (
                                                    <> – {new Date(
                                                        selectedTicket.ticketType?.session?.endAt || selectedTicket.event.endAt,
                                                    ).toLocaleString("vi-VN")}</>
                                                )}
                                            </p>
                                        )}
                                    </div>

                                    <dl className="space-y-0 rounded-xl border border-slate-100 px-4">
                                        <div className="flex items-baseline justify-between gap-4 border-b border-slate-50 py-2.5">
                                            <dt className="shrink-0 text-xs text-slate-500">Mã vé</dt>
                                            <dd className="break-all text-right font-mono text-xs font-medium text-slate-800">
                                                {selectedTicket.ticketCode || "—"}
                                            </dd>
                                        </div>
                                        <div className="flex items-baseline justify-between gap-4 border-b border-slate-50 py-2.5">
                                            <dt className="shrink-0 text-xs text-slate-500">Trạng thái</dt>
                                            <dd>
                                                <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[selectedTicket.status] || "bg-slate-100 text-slate-600"}`}>
                                                    {statusLabels[selectedTicket.status] || "Không xác định"}
                                                </span>
                                            </dd>
                                        </div>
                                        <div className="flex items-baseline justify-between gap-4 border-b border-slate-50 py-2.5">
                                            <dt className="shrink-0 text-xs text-slate-500">Khách hàng</dt>
                                            <dd className="min-w-0 text-right">
                                                <span className="block truncate text-sm font-medium text-slate-800">{getTicketOwner(selectedTicket)}</span>
                                                {selectedTicket.user?.email && (
                                                    <span className="mt-0.5 block truncate text-xs text-slate-500">{selectedTicket.user.email}</span>
                                                )}
                                                {selectedTicket.user?.profile?.phone && (
                                                    <span className="mt-0.5 block text-xs text-slate-500">{selectedTicket.user.profile.phone}</span>
                                                )}
                                            </dd>
                                        </div>
                                        <div className="flex items-baseline justify-between gap-4 border-b border-slate-50 py-2.5">
                                            <dt className="shrink-0 text-xs text-slate-500">Loại vé</dt>
                                            <dd className="text-right text-sm font-medium text-slate-800">
                                                {selectedTicket.ticketType?.name || "—"}
                                            </dd>
                                        </div>
                                        <div className="flex items-baseline justify-between gap-4 border-b border-slate-50 py-2.5">
                                            <dt className="shrink-0 text-xs text-slate-500">Giá vé</dt>
                                            <dd className="text-right text-sm font-medium text-slate-800">
                                                {formatVND(selectedTicket.ticketType?.price || 0)}
                                            </dd>
                                        </div>
                                        {selectedTicket.seat && (
                                            <div className="flex items-baseline justify-between gap-4 border-b border-slate-50 py-2.5">
                                                <dt className="shrink-0 text-xs text-slate-500">Chỗ ngồi</dt>
                                                <dd className="text-right text-sm font-medium text-slate-800">
                                                    {[
                                                        selectedTicket.seat.zone?.code || selectedTicket.seat.zone?.name,
                                                        selectedTicket.seat.rowLabel ? `Hàng ${selectedTicket.seat.rowLabel}` : "",
                                                        selectedTicket.seat.seatNumber ? `Ghế ${selectedTicket.seat.seatNumber}` : "",
                                                    ].filter(Boolean).join(" · ") || "—"}
                                                </dd>
                                            </div>
                                        )}
                                        {selectedTicket.orderItem?.order?.orderCode && (
                                            <div className="flex items-baseline justify-between gap-4 border-b border-slate-50 py-2.5">
                                                <dt className="shrink-0 text-xs text-slate-500">Mã đơn hàng</dt>
                                                <dd className="break-all text-right font-mono text-xs font-medium text-slate-800">
                                                    {selectedTicket.orderItem.order.orderCode}
                                                </dd>
                                            </div>
                                        )}
                                        {selectedTicket.resale && (
                                            <div className="flex items-baseline justify-between gap-4 border-b border-slate-50 py-2.5">
                                                <dt className="shrink-0 text-xs text-slate-500">Bán lại</dt>
                                                <dd className="text-right text-sm font-medium text-slate-800">
                                                    {{
                                                        AVAILABLE: "Đang bán lại",
                                                        RESERVED: "Đang giữ vé bán lại",
                                                        SOLD: "Đã bán lại",
                                                        CANCELLED: "Tin bán lại đã hủy",
                                                        EXPIRED: "Tin bán lại hết hạn",
                                                    }[selectedTicket.resale.status] || selectedTicket.resale.status}
                                                    {selectedTicket.resale.price != null && <> · {formatVND(selectedTicket.resale.price)}</>}
                                                </dd>
                                            </div>
                                        )}
                                        {selectedTicket.issuedAt && (
                                            <div className="flex items-baseline justify-between gap-4 border-b border-slate-50 py-2.5">
                                                <dt className="shrink-0 text-xs text-slate-500">Phát hành lúc</dt>
                                                <dd className="text-right text-sm font-medium text-slate-800">
                                                    {new Date(selectedTicket.issuedAt).toLocaleString("vi-VN")}
                                                </dd>
                                            </div>
                                        )}
                                        {selectedTicket.checkInAt && (
                                            <div className="flex items-baseline justify-between gap-4 py-2.5">
                                                <dt className="shrink-0 text-xs text-slate-500">Check-in lúc</dt>
                                                <dd className="text-right text-sm font-medium text-slate-800">
                                                    {new Date(selectedTicket.checkInAt).toLocaleString("vi-VN")}
                                                </dd>
                                            </div>
                                        )}
                                    </dl>
                                </>
                            ) : null}
                        </div>
                    </aside>
                </>
            )}
        </div>
    );
}

export default TicketManagementPage;
