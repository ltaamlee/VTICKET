import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, CameraOff, QrCode, User } from "lucide-react";

import { isOnlineEvent } from "../../../utils/eventType";
import { Alert } from "../../../components/common/Arlet";
import Pagination from "../../../components/common/Pagination";
import { getEvents } from "../services/eventService";
import {
    checkInByQr,
    getEventSessions,
    getEventTicketStats,
    getTicketDetail,
} from "../services/ticketService";

import { formatVND } from "../../../utils/formatCurrency";
import { useTablePagination } from "../../../hooks/useTablePagination";

function formatDateTime(value) {
    if (!value) return "—";
    return new Date(value).toLocaleString("vi-VN");
}

function CheckInManagementPage({
    eventId: sharedEventId = "",
    sessions: sharedSessions,
    sessionId: sharedSessionId,
    onSessionChange,
    onStatsChange,
} = {}) {
    const isEmbedded = Boolean(sharedEventId);
    const [events, setEvents] = useState([]);
    const [eventId, setEventId] = useState(sharedEventId);
    const [eventsLoading, setEventsLoading] = useState(!isEmbedded);
    const [sessions, setSessions] = useState(sharedSessions || []);
    const [localSessionId, setLocalSessionId] = useState("");
    const isSessionControlled = sharedSessionId !== undefined;
    const sessionId = isSessionControlled ? sharedSessionId : localSessionId;
    const setSessionId = isSessionControlled
        ? (value) => onSessionChange?.(value)
        : setLocalSessionId;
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

    const [stats, setStats] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);

    // Đổi suất diễn (kể cả từ bộ lọc ở header): bỏ kết quả quét cũ.
    useEffect(() => {
        setScanResult(null);
    }, [sessionId]);

    useEffect(() => {
        if (isEmbedded) return undefined;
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

                const totalEventPages = Math.max(1, Number(firstData?.pagination?.totalPages) || 1);
                const remainingPages = await Promise.all(
                    Array.from({ length: totalEventPages - 1 }, (_, index) =>
                        getEvents({ page: index + 2, approvedOnly: true, pageSize: 100 }),
                    ),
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

    // Khi nhúng trong workspace chung, sự kiện/suất diễn do trang cha tải.
    useEffect(() => {
        if (!isEmbedded) return;
        setSessions(sharedSessions || []);
        if (!isSessionControlled) {
            setLocalSessionId(sharedSessions?.[0]?.id || "");
        }
        setScanResult(null);
    }, [isEmbedded, isSessionControlled, sharedSessions]);

    useEffect(() => {
        if (isEmbedded) return undefined;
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

    useEffect(() => {
        if (!eventId) return;
        let cancelled = false;
        getEventTicketStats(eventId)
            .then((response) => {
                if (!cancelled) setStats(response.data || null);
            })
            .catch(() => {
                if (!cancelled) setStats(null);
            });
        return () => {
            cancelled = true;
        };
    }, [eventId, refreshKey]);

    const activeSessionId = sessions.length ? sessionId || null : null;

    useEffect(() => {
        if (!onStatsChange) return;
        onStatsChange(stats);
    }, [stats, onStatsChange]);

    // Sau khi check-in thành công, tải chi tiết vé (người mua, loại vé, chỗ ngồi)
    // để hiển thị đầy đủ thông tin vé vừa quét.
    const loadTicketDetail = useCallback(async (ticketId) => {
        if (!ticketId) return null;
        try {
            const response = await getTicketDetail(ticketId);
            return response.data || null;
        } catch {
            return null;
        }
    }, []);

    const submitQrToken = useCallback(
        async (rawToken) => {
            const trimmed = String(rawToken || "").trim();
            if (!trimmed || !eventId || isOnlineEvent(events.find((item) => item.id === eventId)) || scanningRef.current) return;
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
                const detail = await loadTicketDetail(ticket?.id);
                setScanResult({
                    ok: true,
                    message: `Check-in thành công vé ${ticket?.ticketCode || ""}`,
                    ticket: { ...ticket, ...detail },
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
        },
        [eventId, events, sessions.length, activeSessionId, loadTicketDetail],
    );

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
                              : "Không thể mở camera để quét mã QR.",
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

    const selectedEvent = events.find((item) => item.id === eventId) || null;
    const isSelectedEventOnline = isOnlineEvent(selectedEvent);
    const totalCount = stats?.total ?? 0;
    const checkedInCount = stats?.checkedIn ?? 0;
    const issuedCount = stats?.issued ?? 0;
    const checkInRate = totalCount ? Math.round((checkedInCount / totalCount) * 100) : 0;
    const ticketTypeTable = useTablePagination(stats?.byTicketType || []);

    return (
        <div className="space-y-6">
            {!isEmbedded && (
                <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Quản lý check-in</h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Quét mã QR hoặc check-in thủ công theo từng suất diễn.
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
                        <label className="w-full sm:w-64">
                            <span className="mb-1.5 block text-xs font-semibold text-slate-600">Sự kiện</span>
                            <select
                                value={eventId}
                                onChange={(event) => {
                                    setEventId(event.target.value);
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
                                        {eventsLoading ? "Đang tải sự kiện..." : "Chưa có sự kiện"}
                                    </option>
                                )}
                            </select>
                        </label>
                    </div>
                </div>
            )}

            {/* Suất diễn: chỉ hiện khi trang dùng độc lập (trong workspace đã có bộ lọc ở header) */}
            {!isEmbedded && eventId && sessions.length > 0 && (
                <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center">
                    <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Suất diễn
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                        {sessions.map((session) => {
                            const active = session.id === sessionId;
                            return (
                                <button
                                    key={session.id}
                                    type="button"
                                    onClick={() => {
                                        setSessionId(session.id);
                                        setScanResult(null);
                                    }}
                                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                                        active
                                            ? "bg-indigo-600 text-white shadow-sm"
                                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                    }`}
                                >
                                    {formatDateTime(session.startAt)}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {isSelectedEventOnline ? (
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-6 text-center">
                    <QrCode className="mx-auto h-8 w-8 text-indigo-500" />
                    <p className="mt-3 font-semibold text-indigo-900">
                        Sự kiện trực tuyến không hỗ trợ check-in tại cổng
                    </p>
                    <p className="mt-1 text-sm text-indigo-700">
                        Người mua vé truy cập bằng đường dẫn họp trực tuyến đã gửi trong vé và email.
                    </p>
                </div>
            ) : eventId && (
                <>
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                                    <QrCode className="h-5 w-5 text-indigo-600" />
                                    Quét mã QR check-in
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Bật camera và đưa mã QR của vé vào khung để check-in.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setCameraActive((prev) => !prev)}
                                className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                                    cameraActive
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
                            <div className="mt-4">
                                <Alert variant="error">{cameraError}</Alert>
                            </div>
                        )}

                        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
                                {cameraActive ? (
                                    <div className="relative aspect-square w-full max-w-sm overflow-hidden rounded-2xl border-2 border-indigo-500/40 bg-slate-950">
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
                                                {scanning
                                                    ? "Đang xác thực vé..."
                                                    : "Đưa mã QR vào giữa khung"}
                                            </span>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center gap-2 py-10 text-center text-slate-400">
                                        <CameraOff className="h-8 w-8" />
                                        <p className="text-sm">Camera đang tắt</p>
                                    </div>
                                )}
                                <canvas ref={canvasRef} className="hidden" />
                            </div>

                            {/* Thông tin vé vừa quét */}
                            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                                {!scanResult ? (
                                    <div className="flex h-full min-h-[180px] flex-col items-center justify-center gap-2 text-center text-slate-400">
                                        <QrCode className="h-8 w-8" />
                                        <p className="text-sm">
                                            Thông tin vé sẽ hiển thị ở đây sau khi quét.
                                        </p>
                                    </div>
                                ) : scanResult.ok ? (
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2 text-emerald-700">
                                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100">
                                                <QrCode className="h-4 w-4" />
                                            </span>
                                            <p className="text-sm font-semibold">{scanResult.message}</p>
                                        </div>

                                        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                                            <div className="col-span-2">
                                                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                                    Mã vé
                                                </dt>
                                                <dd className="break-all font-mono font-semibold text-slate-900">
                                                    {scanResult.ticket?.ticketCode || "—"}
                                                </dd>
                                            </div>
                                            <div className="col-span-2">
                                                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                                    Người mua
                                                </dt>
                                                <dd className="flex items-center gap-1.5 font-medium text-slate-900">
                                                    <User className="h-3.5 w-3.5 text-slate-400" />
                                                    {scanResult.ticket?.user?.profile?.fullName ||
                                                        scanResult.ticket?.user?.email ||
                                                        "Không xác định"}
                                                </dd>
                                                {scanResult.ticket?.user?.email && (
                                                    <dd className="text-xs text-slate-500">
                                                        {scanResult.ticket.user.email}
                                                    </dd>
                                                )}
                                            </div>
                                            <div>
                                                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                                    Loại vé
                                                </dt>
                                                <dd className="text-slate-800">
                                                    {scanResult.ticket?.ticketType?.name || "—"}
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                                    Chỗ ngồi
                                                </dt>
                                                <dd className="text-slate-800">
                                                    {scanResult.ticket?.seat
                                                        ? `${scanResult.ticket.seat.zone?.code || scanResult.ticket.seat.zone?.name || ""} ${scanResult.ticket.seat.rowLabel || ""}${scanResult.ticket.seat.seatNumber || ""}`.trim()
                                                        : "_"}
                                                </dd>
                                            </div>
                                            <div className="col-span-2">
                                                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                                    Thời gian check-in
                                                </dt>
                                                <dd className="text-slate-800">
                                                    {formatDateTime(scanResult.ticket?.checkInAt)}
                                                </dd>
                                            </div>
                                        </dl>
                                    </div>
                                ) : (
                                    <Alert variant="error">
                                        <p className="font-semibold">{scanResult.message}</p>
                                    </Alert>
                                )}
                            </div>
                        </div>
                    </section>

                    <section className="grid gap-3 lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
                        {/* Tổng quan: vòng tròn tỷ lệ check-in */}
                        <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                            <h2 className="self-start text-base font-semibold text-slate-900">Tổng quan</h2>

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
                                    <span className="text-xs text-slate-500">check-in</span>
                                </div>
                            </div>

                            <div className="flex w-full flex-col gap-2">
                                <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5">
                                    <span className="flex items-center gap-2 text-sm text-slate-600">
                                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                                        Đã check-in
                                    </span>
                                    <span className="text-sm font-semibold text-slate-900">
                                        {checkedInCount.toLocaleString("vi-VN")} vé
                                    </span>
                                </div>
                                <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5">
                                    <span className="flex items-center gap-2 text-sm text-slate-600">
                                        <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                                        Chưa check-in
                                    </span>
                                    <span className="text-sm font-semibold text-slate-900">
                                        {issuedCount.toLocaleString("vi-VN")} vé
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Chi tiết theo loại vé */}
                        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                            <h2 className="text-base font-semibold text-slate-900">Chi tiết theo loại vé</h2>

                            <div className="mt-3 overflow-x-auto">
                                <table className="data-table w-full min-w-[640px] text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                                            <th className="w-12 px-3 py-2.5 font-semibold">STT</th>
                                            <th className="px-3 py-2.5 font-semibold">Loại vé</th>
                                            <th className="px-3 py-2.5 text-right font-semibold">Giá bán</th>
                                            <th className="px-3 py-2.5 text-right font-semibold">Đã bán</th>
                                            <th className="px-3 py-2.5 text-right font-semibold">
                                                Đã check-in
                                            </th>
                                            <th className="w-[30%] px-3 py-2.5 font-semibold">
                                                Tỉ lệ check-in
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {ticketTypeTable.items.length ? (
                                            ticketTypeTable.items.map((type, index) => (
                                                <tr key={type.id} className="text-slate-700">
                                                    <td className="px-3 py-3 text-slate-500">
                                                        {ticketTypeTable.offset + index + 1}
                                                    </td>
                                                    <td className="px-3 py-3 font-medium text-slate-900">
                                                        {type.name}
                                                    </td>
                                                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                                                        {formatVND(type.price)}
                                                    </td>
                                                    <td className="px-3 py-3 text-right tabular-nums">
                                                        {type.sold.toLocaleString("vi-VN")}
                                                    </td>
                                                    <td className="px-3 py-3 text-right tabular-nums">
                                                        {type.checkedIn.toLocaleString("vi-VN")} /{" "}
                                                        {type.sold.toLocaleString("vi-VN")}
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
                                                <td
                                                    colSpan={6}
                                                    className="px-3 py-8 text-center text-slate-400"
                                                >
                                                    {stats ? "Chưa có dữ liệu vé" : "Đang tải..."}
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            {ticketTypeTable.totalPages > 1 && (
                                <Pagination
                                    page={ticketTypeTable.page}
                                    totalPages={ticketTypeTable.totalPages}
                                    onPageChange={ticketTypeTable.setPage}
                                />
                            )}
                        </div>
                    </section>

                </>
            )}
        </div>
    );
}

export default CheckInManagementPage;
