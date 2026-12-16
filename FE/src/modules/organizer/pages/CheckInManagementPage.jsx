import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import {
    Camera,
    CameraOff,
    CircleAlert,
    LoaderCircle,
    QrCode,
    Search,
} from "lucide-react";

import Pagination from "../../../components/common/Pagination";
import { TableStateRow } from "../../../components/common/table/TableState";
import DataCardList, { DataCard } from "../../../components/common/table/DataCardList";
import { Alert } from "../../../components/common/Arlet";
import IconButton from "../../../components/common/button/IconButton";
import { getEvents } from "../services/eventService";
import {
    checkInByQr,
    checkInTicket,
    getEventSessions,
    getEventTickets,
    getEventTicketStats,
} from "../services/ticketService";

import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";

const CHECKIN_FILTERS = [
    { value: "", label: "Tất cả vé" },
    { value: "ISSUED", label: "Chưa check-in" },
    { value: "CHECKED_IN", label: "Đã check-in" },
];

function getTicketOwner(ticket) {
    return ticket?.user?.profile?.fullName || ticket?.user?.email || "Khách hàng";
}

function formatDateTime(value) {
    if (!value) return "—";
    return new Date(value).toLocaleString("vi-VN");
}

function CheckInManagementPage() {
    const PAGE_SIZE = useDefaultPageSize();
    const [events, setEvents] = useState([]);
    const [eventId, setEventId] = useState("");
    const [eventsLoading, setEventsLoading] = useState(true);
    const [sessions, setSessions] = useState([]);
    const [sessionId, setSessionId] = useState("");
    const [sessionsLoading, setSessionsLoading] = useState(false);

    const [, setQrToken] = useState("");
    const [scanning, setScanning] = useState(false);
    const [scanResult, setScanResult] = useState(null);
    const [cameraActive, setCameraActive] = useState(false);
    const [cameraError, setCameraError] = useState("");
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const scanningRef = useRef(false);
    const lastScanRef = useRef({ token: "", at: 0 });

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [tickets, setTickets] = useState([]);
    const [stats, setStats] = useState(null);
    const [keywordInput, setKeywordInput] = useState("");
    const [keyword, setKeyword] = useState("");
    const [status, setStatus] = useState("ISSUED");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [processingTicketId, setProcessingTicketId] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let cancelled = false;

        async function loadEvents() {
            setEventsLoading(true);
            try {
                const firstResponse = await getEvents({ page: 1, approvedOnly: true });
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
                        getEvents({ page: index + 2, approvedOnly: true })
                    )
                );
                const allEvents = [
                    ...firstEvents,
                    ...remainingPages.flatMap((response) => response.data?.events || []),
                ];

                if (!cancelled) {
                    setEvents(allEvents);
                    setEventId((current) => current || allEvents[0]?.id || "");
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

    useEffect(() => {
        if (!eventId) {
            setSessions([]);
            setSessionId("");
            return;
        }
        let cancelled = false;
        setSessionsLoading(true);
        getEventSessions(eventId)
            .then((response) => {
                if (cancelled) return;
                const list = Array.isArray(response.data) ? response.data : [];
                setSessions(list);
                setSessionId(list[0]?.id || "");
            })
            .catch(() => {
                if (!cancelled) {
                    setSessions([]);
                    setSessionId("");
                }
            })
            .finally(() => {
                if (!cancelled) setSessionsLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [eventId]);

    const loadTickets = useCallback(async () => {
        if (!eventId) return null;
        const [ticketResponse, statsResponse] = await Promise.all([
            getEventTickets(eventId, {
                page,
                pageSize: PAGE_SIZE,
                keyword,
                status,
                sessionId: sessions.length ? sessionId : "",
            }),
            getEventTicketStats(eventId),
        ]);
        return {
            tickets: ticketResponse.data?.tickets || [],
            totalPages: ticketResponse.data?.pagination?.totalPages || 1,
            stats: statsResponse.data,
        };
    }, [eventId, page, keyword, status, sessionId, sessions.length, PAGE_SIZE]);

    useEffect(() => {
        if (!eventId || sessionsLoading) return;
        let cancelled = false;
        setLoading(true);
        loadTickets()
            .then((result) => {
                if (!cancelled && result) {
                    setTickets(result.tickets);
                    setTotalPages(result.totalPages);
                    setStats(result.stats);
                    setError("");
                }
            })
            .catch((requestError) => {
                if (!cancelled) {
                    setError(
                        requestError.message || "Không thể tải danh sách vé check-in."
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [eventId, sessionsLoading, loadTickets, refreshKey]);

    const activeSessionId = sessions.length ? sessionId || null : null;

    const submitQrToken = useCallback(async (rawToken) => {
        const trimmed = String(rawToken || "").trim();
        if (!trimmed || !eventId || scanningRef.current) return;
        if (sessions.length && !activeSessionId) {
            setScanResult({
                ok: false,
                message: "Vui lòng chọn suất diễn trước khi check-in.",
            });
            return;
        }

        scanningRef.current = true;
        setScanning(true);
        setScanResult(null);
        try {
            const response = await checkInByQr(eventId, {
                sessionId: activeSessionId,
                qrToken: trimmed,
            });
            const ticket = response.data;
            setScanResult({
                ok: true,
                message: `Check-in thành công vé ${ticket?.ticketCode || ""}`,
                ticket,
            });
            setQrToken("");
            setRefreshKey((current) => current + 1);
        } catch (requestError) {
            setScanResult({
                ok: false,
                message: requestError.message || "Check-in thất bại.",
            });
        } finally {
            scanningRef.current = false;
            setScanning(false);
        }
    }, [eventId, sessions.length, activeSessionId]);

    useEffect(() => {
        if (!cameraActive) {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach((track) => track.stop());
                streamRef.current = null;
            }
            return;
        }

        if (!navigator.mediaDevices?.getUserMedia) {
            setCameraError("Trình duyệt không hỗ trợ truy cập camera (cần HTTPS hoặc localhost).");
            setCameraActive(false);
            return;
        }

        let cancelled = false;
        let rafId = 0;

        async function startCamera() {
            setCameraError("");
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: "environment" },
                    audio: false,
                });
                if (cancelled) {
                    stream.getTracks().forEach((track) => track.stop());
                    return;
                }
                streamRef.current = stream;
                const video = videoRef.current;
                if (!video) return;
                video.srcObject = stream;
                await video.play();

                let lastDecodeAt = 0;
                const tick = (timestamp) => {
                    if (cancelled) return;
                    const canvas = canvasRef.current;
                    if (
                        timestamp - lastDecodeAt >= 180 &&
                        video.readyState === video.HAVE_ENOUGH_DATA &&
                        canvas
                    ) {
                        lastDecodeAt = timestamp;
                        const vw = video.videoWidth;
                        const vh = video.videoHeight;
                        if (vw && vh) {
                            const scale = Math.min(1, 640 / Math.max(vw, vh));
                            const width = Math.round(vw * scale);
                            const height = Math.round(vh * scale);
                            if (canvas.width !== width) canvas.width = width;
                            if (canvas.height !== height) canvas.height = height;
                            const ctx = canvas.getContext("2d", { willReadFrequently: true });
                            ctx.drawImage(video, 0, 0, width, height);
                            const imageData = ctx.getImageData(0, 0, width, height);
                            const code = jsQR(imageData.data, width, height, {
                                inversionAttempts: "dontInvert",
                            });
                            if (code?.data) {
                                const detected = code.data.trim();
                                const now = Date.now();
                                if (
                                    !scanningRef.current &&
                                    (detected !== lastScanRef.current.token ||
                                        now - lastScanRef.current.at > 2500)
                                ) {
                                    lastScanRef.current = { token: detected, at: now };
                                    setQrToken(detected);
                                    submitQrToken(detected);
                                }
                            }
                        }
                    }
                    rafId = requestAnimationFrame(tick);
                };
                rafId = requestAnimationFrame(tick);
            } catch (err) {
                if (!cancelled) {
                    setCameraError(
                        err.name === "NotAllowedError"
                            ? "Bạn đã từ chối quyền truy cập camera."
                            : err.name === "NotFoundError"
                                ? "Không tìm thấy thiết bị camera."
                                : "Không thể mở camera để quét mã QR."
                    );
                    setCameraActive(false);
                }
            }
        }

        startCamera();

        return () => {
            cancelled = true;
            if (rafId) cancelAnimationFrame(rafId);
            if (streamRef.current) {
                streamRef.current.getTracks().forEach((track) => track.stop());
                streamRef.current = null;
            }
        };
    }, [cameraActive, submitQrToken]);

    const handleRowCheckIn = async (ticket) => {
        setProcessingTicketId(ticket.id);
        setScanResult(null);
        try {
            const targetSessionId = ticket.ticketType?.sessionId ?? activeSessionId;
            const response = await checkInTicket(ticket.id, targetSessionId);
            setScanResult({
                ok: true,
                message: `Check-in thành công vé ${response.data?.ticketCode || ticket.ticketCode}`,
                ticket: response.data,
            });
            setRefreshKey((current) => current + 1);
        } catch (requestError) {
            setScanResult({
                ok: false,
                message: requestError.message || "Không thể check-in vé.",
            });
        } finally {
            setProcessingTicketId("");
        }
    };

    const handleSearch = (event) => {
        event.preventDefault();
        const nextKeyword = keywordInput.trim();
        if (nextKeyword === keyword && page === 1) return;
        setPage(1);
        setKeyword(nextKeyword);
    };

    const totalCount = stats?.total ?? 0;
    const checkedInCount = stats?.checkedIn ?? 0;
    const issuedCount = stats?.issued ?? 0;
    const checkInRate = totalCount ? Math.round((checkedInCount / totalCount) * 100) : 0;

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Quản lý check-in
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Quét mã QR hoặc check-in thủ công theo từng suất diễn.
                    </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                    <label className="w-full sm:w-64">
                        <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                            Sự kiện
                        </span>
                        <select
                            value={eventId}
                            onChange={(event) => {
                                setEventId(event.target.value);
                                setPage(1);
                                setScanResult(null);
                            }}
                            disabled={eventsLoading || !events.length}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
                        >
                            {events.length ? (
                                events.map((event) => (
                                    <option key={event.id} value={event.id}>
                                        {event.name}
                                    </option>
                                ))
                            ) : (
                                <option value="">
                                    {eventsLoading
                                        ? "Đang tải sự kiện..."
                                        : "Chưa có sự kiện"}
                                </option>
                            )}
                        </select>
                    </label>

                    {sessions.length > 0 && (
                        <label className="w-full sm:w-64">
                            <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                                Suất diễn
                            </span>
                            <select
                                value={sessionId}
                                onChange={(event) => {
                                    setSessionId(event.target.value);
                                    setPage(1);
                                    setScanResult(null);
                                }}
                                disabled={sessionsLoading}
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                            >
                                {sessions.map((session) => (
                                    <option key={session.id} value={session.id}>
                                        {formatDateTime(session.startAt)}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}
                </div>
            </div>

            {eventId && (
                <>
                    <section className="grid gap-3 lg:grid-cols-3">
                        {/* Tổng quan: vòng tròn tỷ lệ check-in */}
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
                            <h2 className="text-base font-semibold text-slate-900">
                                Tổng quan
                            </h2>

                            <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row">
                                <div className="flex flex-col items-center gap-2">
                                    <div
                                        className="flex h-36 w-36 items-center justify-center rounded-full"
                                        style={{
                                            background: `conic-gradient(#10b981 ${checkInRate * 3.6}deg, #e2e8f0 0deg)`,
                                        }}
                                    >
                                        <div className="flex h-[116px] w-[116px] flex-col items-center justify-center rounded-full bg-white">
                                            <span className="text-2xl font-bold text-emerald-600">
                                                {checkInRate}%
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-xs text-slate-500">
                                        Tỷ lệ check-in
                                    </p>
                                </div>

                                <div className="flex w-full flex-1 flex-col gap-3">
                                    <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
                                        <span className="flex items-center gap-2 text-sm text-slate-600">
                                            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                                            Đã check-in
                                        </span>
                                        <span className="text-lg font-semibold text-slate-900">
                                            {checkedInCount.toLocaleString("vi-VN")} vé
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
                                        <span className="flex items-center gap-2 text-sm text-slate-600">
                                            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                                            Chưa check-in
                                        </span>
                                        <span className="text-lg font-semibold text-slate-900">
                                            {issuedCount.toLocaleString("vi-VN")} vé
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Chi tiết theo loại vé */}
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
                            <h2 className="text-base font-semibold text-slate-900">
                                Chi tiết theo loại vé
                            </h2>

                            <div className="mt-3 overflow-x-auto">
                                <table className="w-full min-w-[640px] text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                                            <th className="px-3 py-2.5 font-semibold">Loại vé</th>
                                            <th className="px-3 py-2.5 font-semibold">Giá bán</th>
                                            <th className="px-3 py-2.5 font-semibold">Đã bán</th>
                                            <th className="px-3 py-2.5 font-semibold">Đã check-in</th>
                                            <th className="w-[30%] px-3 py-2.5 font-semibold">Tỉ lệ check-in</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {(stats?.byTicketType || []).length ? (
                                            stats.byTicketType.map((type) => (
                                                <tr key={type.id} className="text-slate-700">
                                                    <td className="px-3 py-3 font-medium text-slate-900">
                                                        {type.name}
                                                    </td>
                                                    <td className="px-3 py-3 whitespace-nowrap">
                                                        {Number(type.price || 0).toLocaleString("vi-VN")}đ
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        {type.sold.toLocaleString("vi-VN")}
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        {type.checkedIn.toLocaleString("vi-VN")} / {type.sold.toLocaleString("vi-VN")}
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <div className="flex items-center gap-2">
                                                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                                                                <div
                                                                    className="h-full rounded-full bg-emerald-500"
                                                                    style={{ width: `${type.checkInRate}%` }}
                                                                />
                                                            </div>
                                                            <span className="w-10 shrink-0 text-right text-xs font-semibold text-slate-600">
                                                                {type.checkInRate}%
                                                            </span>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={5} className="px-3 py-8 text-center text-slate-400">
                                                    {loading ? "Đang tải..." : "Chưa có dữ liệu vé"}
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                                    <QrCode className="h-5 w-5 text-indigo-600" />
                                    Quét mã QR check-in
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setCameraActive((prev) => !prev)}
                                className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${cameraActive
                                    ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                                    : "bg-indigo-600 text-white hover:bg-indigo-700"
                                    }`}
                            >
                                {cameraActive ? (
                                    <>
                                        <CameraOff className="h-4 w-4" />
                                        Tắt camera
                                    </>
                                ) : (
                                    <>
                                        <Camera className="h-4 w-4" />
                                        Bật camera quét QR
                                    </>
                                )}
                            </button>
                        </div>

                        {cameraError && (
                            <div
                                role="alert"
                                className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                            >
                                <CircleAlert className="h-4 w-4 shrink-0" />
                                {cameraError}
                            </div>
                        )}

                        {cameraActive && (
                            <div className="mt-4 flex flex-col items-center">
                                <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border-2 border-indigo-500/40 bg-slate-950 aspect-square">
                                    <video
                                        ref={videoRef}
                                        muted
                                        playsInline
                                        className="h-full w-full object-cover"
                                    />
                                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                        <div className="h-56 w-56 rounded-2xl border-2 border-emerald-400 shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]" />
                                    </div>
                                    <div className="pointer-events-none absolute inset-x-0 bottom-3 text-center">
                                        <span className="rounded-full bg-slate-900/80 px-3 py-1 text-xs font-medium text-white">
                                            {scanning ? "Đang xác thực vé..." : "Đưa mã QR vào giữa khung"}
                                        </span>
                                    </div>
                                </div>
                                <canvas ref={canvasRef} className="hidden" />
                            </div>
                        )}

                        {scanResult && (
                            <Alert
                                variant={scanResult.ok ? "success" : "error"}
                                className="mt-4"
                            >
                                <p className="font-semibold">{scanResult.message}</p>
                                {scanResult.ticket?.checkInAt && (
                                    <p className="mt-0.5 text-xs">
                                        Thời gian check-in: {formatDateTime(scanResult.ticket.checkInAt)}
                                    </p>
                                )}
                            </Alert>
                        )}
                    </section>

                    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
                            <h2 className="font-semibold text-slate-900">
                                Danh sách vé check-in
                            </h2>
                            <div className="flex flex-col gap-2 sm:flex-row">
                                <form onSubmit={handleSearch} className="flex gap-2">
                                    <div className="relative flex-1 sm:w-64">
                                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                        <input
                                            value={keywordInput}
                                            onChange={(event) =>
                                                setKeywordInput(event.target.value)
                                            }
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
                                        setStatus(event.target.value);
                                        setPage(1);
                                    }}
                                    aria-label="Lọc trạng thái check-in"
                                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500"
                                >
                                    {CHECKIN_FILTERS.map((filter) => (
                                        <option key={filter.value || "all"} value={filter.value}>
                                            {filter.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {error && (
                            <div
                                role="alert"
                                className="m-4 flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-700"
                            >
                                <CircleAlert className="h-4 w-4 shrink-0" />
                                {error}
                            </div>
                        )}

                        <DataCardList
                            items={tickets}
                            loading={loading}
                            loadingTitle="Đang tải danh sách..."
                            emptyTitle="Không có vé phù hợp"
                            emptyDescription="Thử thay đổi từ khóa hoặc bộ lọc."
                            className="px-4"
                            renderItem={(ticket, index) => (
                                <DataCard
                                    key={ticket.id}
                                    index={(page - 1) * PAGE_SIZE + index + 1}
                                    title={ticket.ticketCode}
                                    subtitle={getTicketOwner(ticket)}
                                    badges={
                                        <span
                                            className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${ticket.status === "CHECKED_IN"
                                                ? "bg-indigo-50 text-indigo-700"
                                                : ticket.status === "ISSUED"
                                                    ? "bg-emerald-50 text-emerald-700"
                                                    : "bg-slate-100 text-slate-600"
                                                }`}
                                        >
                                            {ticket.status === "CHECKED_IN"
                                                ? "Đã check-in"
                                                : ticket.status === "ISSUED"
                                                    ? "Chưa check-in"
                                                    : ticket.status}
                                        </span>
                                    }
                                    fields={[
                                        {
                                            key: "type",
                                            label: "Loại vé",
                                            value: ticket.ticketType?.name || "—",
                                        },
                                        {
                                            key: "seat",
                                            label: "Chỗ ngồi",
                                            value: ticket.seat
                                                ? `${ticket.seat.zone?.name || ""} ${ticket.seat.rowLabel || ""}${ticket.seat.seatNumber || ""}`.trim()
                                                : "Không chọn ghế",
                                        },
                                        {
                                            key: "checkInAt",
                                            label: "Thời gian check-in",
                                            value: formatDateTime(ticket.checkInAt),
                                            className: "col-span-2",
                                        },
                                    ]}
                                    actions={
                                        ticket.status === "ISSUED" ? (
                                            processingTicketId === ticket.id ? (
                                                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                                                    <LoaderCircle className="h-4 w-4 animate-spin" />
                                                </span>
                                            ) : (
                                                <IconButton
                                                    icon="approve"
                                                    variant="approve"
                                                    title="Check-in vé"
                                                    onClick={() => handleRowCheckIn(ticket)}
                                                />
                                            )
                                        ) : (
                                            <span className="text-xs text-slate-400">—</span>
                                        )
                                    }
                                />
                            )}
                        />

                        <div className="hidden w-full min-w-0 overflow-x-auto md:block">
                            <table className="data-table w-full min-w-[820px] table-fixed text-left text-sm">
                                <thead className="text-xs">
                                    <tr>
                                        <th className="w-[6%] px-3 py-3 font-semibold sm:px-4">STT</th>
                                        <th className="w-[16%] px-3 py-3 font-semibold sm:px-4">Mã vé</th>
                                        <th className="w-[20%] px-3 py-3 font-semibold sm:px-4">Khách hàng</th>
                                        <th className="hidden w-[12%] px-3 py-3 font-semibold md:table-cell md:px-4">Loại vé</th>
                                        <th className="hidden w-[14%] px-3 py-3 font-semibold lg:table-cell lg:px-4">Chỗ ngồi</th>
                                        <th className="w-[12%] px-3 py-3 font-semibold sm:px-4">Trạng thái</th>
                                        <th className="hidden w-[12%] px-3 py-3 font-semibold xl:table-cell xl:px-4">Thời gian check-in</th>
                                        <th className="w-[8%] px-3 py-3 text-right font-semibold sm:px-4">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {loading ? (
                                        <tr>
                                            <td
                                                colSpan={8}
                                                className="px-5 py-12 text-center text-slate-500"
                                            >
                                                <LoaderCircle className="mx-auto h-5 w-5 animate-spin" />
                                                <span className="mt-2 block">Đang tải danh sách...</span>
                                            </td>
                                        </tr>
                                    ) : tickets.length ? (
                                        tickets.map((ticket, index) => (
                                            <tr key={ticket.id} className="hover:bg-slate-50">
                                                <td className="px-3 py-4 text-slate-500 sm:px-4">
                                                    {(page - 1) * PAGE_SIZE + index + 1}
                                                </td>
                                                <td className="truncate px-3 py-4 font-mono font-semibold text-slate-900 sm:px-4" title={ticket.ticketCode}>
                                                    {ticket.ticketCode}
                                                </td>
                                                <td className="truncate px-3 py-4 text-slate-700 sm:px-4" title={getTicketOwner(ticket)}>
                                                    {getTicketOwner(ticket)}
                                                </td>
                                                <td className="hidden truncate px-3 py-4 text-slate-700 md:table-cell md:px-4" title={ticket.ticketType?.name || ""}>
                                                    {ticket.ticketType?.name || "—"}
                                                </td>
                                                <td className="hidden truncate px-3 py-4 text-slate-600 lg:table-cell lg:px-4">
                                                    {ticket.seat
                                                        ? `${ticket.seat.zone?.name || ""} ${ticket.seat.rowLabel || ""}${ticket.seat.seatNumber || ""}`.trim()
                                                        : "Không chọn ghế"}
                                                </td>
                                                <td className="px-3 py-4 sm:px-4">
                                                    <span
                                                        className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${ticket.status === "CHECKED_IN"
                                                            ? "bg-indigo-50 text-indigo-700"
                                                            : ticket.status === "ISSUED"
                                                                ? "bg-emerald-50 text-emerald-700"
                                                                : "bg-slate-100 text-slate-600"
                                                            }`}
                                                    >
                                                        {ticket.status === "CHECKED_IN"
                                                            ? "Đã check-in"
                                                            : ticket.status === "ISSUED"
                                                                ? "Chưa check-in"
                                                                : ticket.status}
                                                    </span>
                                                </td>
                                                <td className="hidden truncate px-3 py-4 text-slate-600 xl:table-cell xl:px-4">
                                                    {formatDateTime(ticket.checkInAt)}
                                                </td>
                                                <td className="px-3 py-4 text-right sm:px-4">
                                                    <div className="flex justify-end">
                                                        {ticket.status === "ISSUED" ? (
                                                            processingTicketId === ticket.id ? (
                                                                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                                                                    <LoaderCircle className="h-4 w-4 animate-spin" />
                                                                </span>
                                                            ) : (
                                                                <IconButton
                                                                    icon="approve"
                                                                    variant="approve"
                                                                    title="Check-in vé"
                                                                    onClick={() => handleRowCheckIn(ticket)}
                                                                />
                                                            )
                                                        ) : (
                                                            <span className="text-xs text-slate-400">—</span>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <TableStateRow
                                            colSpan={8}
                                            state="empty"
                                            title="Không có vé phù hợp"
                                            description="Thử thay đổi từ khóa hoặc bộ lọc."
                                        />
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <Pagination
                            page={page}
                            totalPages={totalPages}
                            onPageChange={(nextPage) => setPage(nextPage)}
                        />
                    </section>
                </>
            )}
        </div>
    );
}

export default CheckInManagementPage;
