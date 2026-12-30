import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { QrCode, Ticket, Layers, ShoppingBag, CheckCircle2, DoorOpen } from "lucide-react";

import Tabs from "../../../components/common/Tabs";
import { Alert } from "../../../components/common/Arlet";
import StatCard from "../../../components/common/stats/StatCard";
import StatsGrid from "../../../components/common/stats/StatsGrid";
import { getEventSessions } from "../services/ticketService";
import { getEvents } from "../services/eventService";
import TicketManagementPage from "./TicketManagementPage";
import { isOnlineEvent } from "../../../utils/eventType";
import CheckInManagementPage from "./CheckInManagementPage";
import { formatDateTime } from "../../../utils/date";

const TAB_REPORTS = "reports";
const TAB_CHECK_IN = "check-in";

function TicketWorkspacePage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab =
        searchParams.get("tab") === TAB_CHECK_IN ? TAB_CHECK_IN : TAB_REPORTS;

    const [events, setEvents] = useState([]);
    const [eventsLoading, setEventsLoading] = useState(true);
    const [eventId, setEventId] = useState("");
    const [sessions, setSessions] = useState([]);
    const [sessionId, setSessionId] = useState("");
    const [error, setError] = useState("");

    // Thẻ thống kê nằm TRÊN tab, dữ liệu do tab đang chọn báo lên (giống admin).
    const [stats, setStats] = useState(null);
    const [statsLoading, setStatsLoading] = useState(true);

    const handleStatsChange = useCallback((nextStats) => {
        setStats(nextStats || null);
        setStatsLoading(false);
    }, []);

    useEffect(() => {
        setStats(null);
        setStatsLoading(true);
    }, [eventId, activeTab]);

    // Tải toàn bộ sự kiện của BTC để dùng chung cho cả 2 tab.
    useEffect(() => {
        let cancelled = false;

        async function loadEvents() {
            setEventsLoading(true);
            try {
                const firstResponse = await getEvents({ page: 1, approvedOnly: true, pageSize: 100 });
                const firstData = firstResponse.data;
                const firstEvents = firstData?.events;
                if (!Array.isArray(firstEvents)) {
                    throw new Error("Dữ liệu sự kiện trả về không hợp lệ.");
                }

                const totalEventPages = Math.max(
                    1,
                    Number(firstData?.pagination?.totalPages) || 1
                );
                const remainingPages = await Promise.all(
                    Array.from({ length: totalEventPages - 1 }, (_, index) =>
                        getEvents({ page: index + 2, approvedOnly: true, pageSize: 100 })
                    )
                );
                const allEvents = [
                    ...firstEvents,
                    ...remainingPages.flatMap(
                        (response) => response.data?.events || []
                    ),
                ];

                if (!cancelled) {
                    setEvents(allEvents);
                    setEventId((current) => current || allEvents[0]?.id || "");
                    setError("");
                }
            } catch (requestError) {
                if (!cancelled) {
                    setError(
                        requestError.message || "Không thể tải danh sách sự kiện."
                    );
                }
            } finally {
                if (!cancelled) setEventsLoading(false);
            }
        }

        loadEvents();
        return () => {
            cancelled = true;
        };
    }, []);

    // Suất diễn của sự kiện đang chọn (dùng cho tab check-in).
    useEffect(() => {
        if (!eventId) {
            setSessions([]);
            return undefined;
        }

        let cancelled = false;
        getEventSessions(eventId)
            .then((response) => {
                if (cancelled) return;
                const list = Array.isArray(response.data) ? response.data : [];
                setSessions(list);
                setSessionId((current) =>
                    list.some((session) => session.id === current)
                        ? current
                        : list[0]?.id || ""
                );
            })
            .catch(() => {
                if (!cancelled) {
                    setSessions([]);
                    setSessionId("");
                }
            });

        return () => {
            cancelled = true;
        };
    }, [eventId]);

    const handleTabChange = (tabId) => {
        const next = new URLSearchParams(searchParams);
        if (tabId === TAB_REPORTS) next.delete("tab");
        else next.set("tab", tabId);
        setSearchParams(next);
    };

    const selectedEvent = events.find((event) => event.id === eventId) || null;
    const isSelectedEventOnline = isOnlineEvent(selectedEvent);
    const tabs = [
        { id: TAB_REPORTS, label: "Quản lý vé", icon: Ticket },
        ...(isSelectedEventOnline
            ? []
            : [{ id: TAB_CHECK_IN, label: "Check-in", icon: QrCode }]),
    ];

    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Quản lý vé</h1>
                <p className="mt-1 text-sm text-gray-500">
                    Theo dõi vé đã bán, check-in và tình trạng phát hành theo từng sự kiện.
                </p>
            </div>

            {/* Thẻ thống kê nằm TRÊN tab, thay đổi theo tab đang chọn */}
            <StatsGrid columns={4}>
                <StatCard
                    label="Tổng sức chứa"
                    value={stats?.total ?? 0}
                    detail={`Đã bán ${(stats?.sold ?? 0).toLocaleString("vi-VN")}`}
                    icon={Layers}
                    iconBg="bg-blue-600"
                    loading={statsLoading && !stats}
                />
                <StatCard
                    label="Còn có thể bán"
                    value={stats?.available ?? 0}
                    detail={`Giữ chỗ ${(stats?.reserved ?? 0).toLocaleString("vi-VN")}`}
                    icon={DoorOpen}
                    iconBg="bg-sky-500"
                    loading={statsLoading && !stats}
                />
                <StatCard
                    label="Đã bán"
                    value={stats?.sold ?? 0}
                    detail={`Trên tổng ${(stats?.total ?? 0).toLocaleString("vi-VN")} vé`}
                    icon={ShoppingBag}
                    iconBg="bg-emerald-600"
                    loading={statsLoading && !stats}
                />
                <StatCard
                    label={isSelectedEventOnline ? "Vé tham gia trực tuyến" : "Đã check-in"}
                    value={isSelectedEventOnline ? (stats?.sold ?? 0) : (stats?.checkedIn ?? 0)}
                    detail={isSelectedEventOnline
                        ? "Sự kiện online không dùng check-in tại cổng"
                        : `Trên ${(stats?.sold ?? 0).toLocaleString("vi-VN")} vé đã bán`}
                    icon={isSelectedEventOnline ? Ticket : CheckCircle2}
                    iconBg={isSelectedEventOnline ? "bg-violet-600" : "bg-indigo-600"}
                    loading={statsLoading && !stats}
                />
            </StatsGrid>

            <Tabs tabs={tabs} activeTab={isSelectedEventOnline ? TAB_REPORTS : activeTab} onChange={handleTabChange} />

                <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                    <label className="w-full min-w-0 sm:w-80">
                        <span className="mb-1.5 block text-xs font-semibold text-gray-600">
                            Sự kiện
                        </span>
                        <select
                            value={eventId}
                            onChange={(event) => setEventId(event.target.value)}
                            disabled={eventsLoading || !events.length}
                            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-gray-100"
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

                    {activeTab === TAB_CHECK_IN && (
                        <label className="w-full min-w-0 sm:w-60">
                            <span className="mb-1.5 block text-xs font-semibold text-gray-600">
                                Suất diễn
                            </span>
                            <select
                                value={sessionId}
                                onChange={(event) => setSessionId(event.target.value)}
                                disabled={!sessions.length}
                                className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-gray-100"
                            >
                                {sessions.length ? (
                                    sessions.map((session) => (
                                        <option key={session.id} value={session.id}>
                                            {formatDateTime(session.startAt)}
                                        </option>
                                    ))
                                ) : (
                                    <option value="">
                                        {eventId ? "Chưa có suất diễn" : "Chọn sự kiện trước"}
                                    </option>
                                )}
                            </select>
                        </label>
                    )}
                </div>

            {error && (
                <Alert variant="error">{error}</Alert>
            )}

            {eventsLoading ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white p-10 text-center text-gray-500">
                    <span className="h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-indigo-600" />
                    <p className="text-sm">Đang tải dữ liệu...</p>
                </div>
            ) : !events.length && !error ? (
                <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
                    <Ticket className="mx-auto h-8 w-8 text-gray-300" />
                    <p className="mt-3 font-semibold text-gray-800">
                        Chưa có sự kiện để quản lý vé
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                        Tạo sự kiện trước để xem danh sách vé.
                    </p>
                </div>
            ) : (
                <div>
                    <div>
                        {eventId && activeTab === TAB_REPORTS && (
                            <TicketManagementPage
                                eventId={eventId}
                                onStatsChange={handleStatsChange}
                            />
                        )}
                    </div>
                    {!isSelectedEventOnline && eventId && activeTab === TAB_CHECK_IN && (
                        <CheckInManagementPage
                            eventId={eventId}
                            sessions={sessions}
                            sessionId={sessionId}
                            onSessionChange={setSessionId}
                            onStatsChange={handleStatsChange}
                        />
                    )}
                </div>
            )}
        </div>
    );
}

export default TicketWorkspacePage;
