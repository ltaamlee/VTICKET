import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { QrCode, Ticket } from "lucide-react";

import Tabs from "../../../components/common/Tabs";
import { getEventSessions } from "../services/ticketService";
import { getEvents } from "../services/eventService";
import TicketManagementPage from "./TicketManagementPage";
import CheckInManagementPage from "./CheckInManagementPage";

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
    const [error, setError] = useState("");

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
                setSessions(Array.isArray(response.data) ? response.data : []);
            })
            .catch(() => {
                if (!cancelled) setSessions([]);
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

    const tabs = [
        { id: TAB_REPORTS, label: "Quản lý vé", icon: Ticket },
        { id: TAB_CHECK_IN, label: "Check-in", icon: QrCode },
    ];

    const selectedEvent = events.find((event) => event.id === eventId);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Vé &amp; Check-in
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Theo dõi vé đã bán và soát vé cho từng sự kiện.
                    </p>
                </div>

                <label className="w-full lg:max-w-sm">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                        Sự kiện
                    </span>
                    <select
                        value={eventId}
                        onChange={(event) => setEventId(event.target.value)}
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
            </div>

            {error && (
                <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                >
                    {error}
                </div>
            )}

            {!eventsLoading && !events.length && !error ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                    <Ticket className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-3 font-semibold text-slate-800">
                        Chưa có sự kiện để quản lý vé
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                        Tạo sự kiện trước để xem danh sách vé.
                    </p>
                </div>
            ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <div className="px-5 pt-4">
                        <Tabs
                            tabs={tabs}
                            activeTab={activeTab}
                            onChange={handleTabChange}
                        />
                    </div>

                    <div className="p-4 sm:p-5">
                        {selectedEvent && (
                            <p className="mb-4 truncate text-sm text-slate-500">
                                <span className="font-semibold text-slate-800">
                                    {selectedEvent.name}
                                </span>
                                {selectedEvent.startAt
                                    ? ` · ${new Date(
                                          selectedEvent.startAt
                                      ).toLocaleString("vi-VN")}`
                                    : ""}
                            </p>
                        )}

                        {eventId && activeTab === TAB_REPORTS && (
                            <TicketManagementPage eventId={eventId} />
                        )}
                        {eventId && activeTab === TAB_CHECK_IN && (
                            <CheckInManagementPage
                                eventId={eventId}
                                sessions={sessions}
                            />
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default TicketWorkspacePage;
