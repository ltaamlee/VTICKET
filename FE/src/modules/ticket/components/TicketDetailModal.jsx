import {
    CalendarDays,
    Clock,
    MapPin,
    Ticket as TicketIcon,
    CheckCircle2,
    Ban,
    Armchair,
    Hourglass,
    ExternalLink,
} from "lucide-react";

import { isOnlineEvent } from "../../../utils/eventType";
import DetailPanel from "../../../components/common/form/DetailPanel";
import { formatVND } from "../../resale/constants/resaleConstants";
import { formatDateTime as formatDateTimeShared } from "../../../utils/date";
import { getTicketDisplayStatus } from "../../../constants/orderStatus";

function formatDateTime(value) {
    return formatDateTimeShared(value, "Chưa cập nhật");
}

const PHASE_META = {
    UPCOMING: { label: "Sắp diễn ra", className: "bg-blue-50 text-blue-700" },
    ONGOING: { label: "Đang diễn ra", className: "bg-emerald-50 text-emerald-700" },
    ENDED: { label: "Đã kết thúc", className: "bg-gray-100 text-gray-600" },
};

const TONE_CLASS = {
    success: "bg-emerald-50 text-emerald-700",
    warning: "bg-amber-50 text-amber-700",
    indigo: "bg-indigo-50 text-indigo-700",
    danger: "bg-rose-50 text-rose-700",
    info: "bg-blue-50 text-blue-700",
    neutral: "bg-slate-100 text-slate-600",
};

const RESALE_STATUS_META = {
    AVAILABLE: "Đang bán lại",
    RESERVED: "Đang giữ để bán lại",
    SOLD: "Đã bán lại",
    CANCELLED: "Tin bán lại đã hủy",
    EXPIRED: "Tin bán lại hết hạn",
};

function Field({ label, children, mono = false, className = "" }) {
    return (
        <div className={`min-w-0 ${className}`}>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-gray-400">{label}</dt>
            <dd className={`mt-1 min-w-0 break-words text-sm font-medium text-gray-900 ${mono ? "break-all font-mono text-xs font-normal" : ""}`}>
                {children ?? "—"}
            </dd>
        </div>
    );
}

function Section({ title, icon: Icon, children, className = "" }) {
    return (
        <section className={`rounded-xl border border-gray-200 bg-white px-4 py-4 ${className}`}>
            <h4 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
                <Icon className="h-3.5 w-3.5" />
                {title}
            </h4>
            {children}
        </section>
    );
}

/**
 * TicketDetailModal - Chi tiết vé của khách hàng (kèm QR check-in khi còn dùng được).
 *
 * Trạng thái vé hiển thị theo ngữ cảnh (getTicketDisplayStatus): vé RESERVED do
 * đang treo bán lại sẽ hiện "Đang bán lại" chứ không phải "Đang giữ chỗ" chung chung.
 */
export default function TicketDetailModal({ ticket, onClose, loading = false }) {
    if (!ticket && !loading) return null;

    const event = ticket?.event || {};
    const ticketType = ticket?.ticketType || {};
    const seat = ticket?.seat;
    const resale = ticket?.resale;

    const session = ticketType.session;
    const eventDate = session?.startAt || event.startAt;
    const eventEnd = session?.endAt || event.endAt;
    const phase = PHASE_META[ticket?.eventPhase] || PHASE_META.UPCOMING;

    const isOnline = isOnlineEvent(event);
    const displayStatus = getTicketDisplayStatus(ticket);
    const statusClass = TONE_CLASS[displayStatus.tone] || TONE_CLASS.neutral;

    const isCheckedIn = ticket?.status === "CHECKED_IN" || Boolean(ticket?.checkInAt);
    const isOnResale = Boolean(resale && resale.status === "AVAILABLE");
    const isResaleSold = Boolean(resale && resale.status === "SOLD");
    const isLocked = ticket?.status === "RESERVED";
    // Chỉ vé offline đã phát hành (ISSUED) mới xuất trình QR check-in.
    // Vé sự kiện online dùng link họp, không dùng QR check-in.
    const showQr = !isOnline && ticket?.status === "ISSUED" && !isCheckedIn && !isResaleSold;

    const qrValue = ticket?.qrToken || ticket?.ticketCode || ticket?.id;
    const seatLabel = seat
        ? [seat.zone?.code || seat.zone?.name, seat.rowLabel ? `Hàng ${seat.rowLabel}` : "", seat.seatNumber ? `Ghế ${seat.seatNumber}` : ""].filter(Boolean).join(" · ")
        : "";

    const resaleBlocked =
        !ticket?.canResell && !resale && !isCheckedIn && ticket?.status === "ISSUED";

    return (
        <DetailPanel
            icon={TicketIcon}
            title="Chi tiết vé"
            onClose={onClose}
            size="md"
            footer={
                <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                    Đóng
                </button>
            }
        >
            {loading || !ticket ? (
                <div className="flex flex-col items-center justify-center gap-2 py-16 text-sm text-gray-400">
                    <span className="h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-indigo-600" />
                    <p>Đang tải thông tin vé...</p>
                </div>
            ) : (
                <div className="space-y-4 text-sm">
                    {/* Thẻ vé: tiêu đề sự kiện + trạng thái */}
                    <div className="overflow-hidden rounded-xl border border-gray-200">
                        {event.thumbnailUrl && (
                            <div className="bg-gray-50">
                                <img
                                    src={event.thumbnailUrl}
                                    alt={event.name || ""}
                                    className="mx-auto max-h-72 w-full object-contain"
                                />
                            </div>
                        )}
                        <div className="bg-white px-4 py-4">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${phase.className}`}>
                                    <CalendarDays className="h-3.5 w-3.5" />
                                    {phase.label}
                                </span>
                                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass}`}>
                                    {isCheckedIn ? <CheckCircle2 className="h-3.5 w-3.5" /> : <TicketIcon className="h-3.5 w-3.5" />}
                                    {displayStatus.label}
                                </span>
                                {resaleBlocked && (
                                    <span
                                        title={ticket.resaleBlockedReason || undefined}
                                        className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-500"
                                    >
                                        <Ban className="h-3.5 w-3.5" />
                                        Không thể bán lại
                                    </span>
                                )}
                            </div>

                            <p className="mt-3 text-base font-semibold leading-snug text-gray-900">
                                {event.name || "—"}
                            </p>
                            {eventDate && (
                                <p className="mt-1.5 flex items-center gap-1.5 text-sm text-gray-600">
                                    <Clock className="h-4 w-4 shrink-0 text-gray-400" />
                                    {formatDateTime(eventDate)}
                                    {eventEnd ? ` – ${formatDateTime(eventEnd)}` : ""}
                                </p>
                            )}
                        <div className="">
                            <p className="flex items-start gap-1.5 text-sm text-gray-600">
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                                <span>{event.location || (isOnline ? "Trực tuyến" : "—")}</span>
                            </p>
                            {isOnline && (
                                <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3">
                                    <p className="text-xs font-semibold text-indigo-800">
                                        Tham gia sự kiện trực tuyến
                                    </p>
                                    {event.onlineMeetingUrl ? (
                                        <>
                                            <p className="mt-1 break-all text-xs text-indigo-700">
                                                {event.onlineMeetingUrl}
                                            </p>
                                            <a
                                                href={event.onlineMeetingUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                                            >
                                                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                                Mở link họp
                                            </a>
                                        </>
                                    ) : (
                                        <p className="mt-1 text-xs text-amber-700">
                                            BTC chưa cập nhật đường dẫn họp trực tuyến. Vui lòng kiểm tra lại trước giờ diễn ra.
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                            {session && (
                                <p className="mt-1.5 text-xs text-gray-400">Vé thuộc suất diễn được chọn trong sự kiện này.</p>
                            )}
                        </div>

                        {/* Đường cắt vé */}
                        <div className="relative border-t border-dashed border-gray-200 bg-white">
                            <span className="absolute -left-2.5 -top-2.5 h-5 w-5 rounded-full border border-gray-200 bg-white" />
                            <span className="absolute -right-2.5 -top-2.5 h-5 w-5 rounded-full border border-gray-200 bg-white" />
                        </div>

                        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 bg-white px-4 py-4">
                            <Field label="Mã vé" mono className="col-span-2">{ticket.ticketCode || "—"}</Field>
                            <Field label="Hạng vé">{ticketType.name || "Vé điện tử"}</Field>
                            <Field label="Chỗ ngồi">
                                {seatLabel ? (
                                    <span className="inline-flex items-center gap-1.5">
                                        <Armchair className="h-4 w-4 shrink-0 text-gray-400" />
                                        {seatLabel}
                                    </span>
                                ) : "—"}
                            </Field>
                            <Field label={isOnResale ? "Giá đang bán lại" : "Giá vé"}>
                                {formatVND(isOnResale ? resale.price : ticketType.price)}
                            </Field>
                            {isOnResale && ticketType.price != null ? (
                                <Field label="Giá gốc">{formatVND(ticketType.price)}</Field>
                            ) : isResaleSold && resale?.price != null ? (
                                <Field label="Giá đã bán lại">{formatVND(resale.price)}</Field>
                            ) : (
                                <Field label="Phát hành lúc">{formatDateTime(ticket.issuedAt)}</Field>
                            )}
                            {!isOnline && ticket.checkInAt && (
                                <Field label="Check-in lúc">{formatDateTime(ticket.checkInAt)}</Field>
                            )}
                        </dl>
                    </div>

                    {/* Giải thích trạng thái giữ vé */}
                    {isLocked && displayStatus.description && (
                        <p className="flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
                            <Hourglass className="mt-0.5 h-4 w-4 shrink-0" />
                            <span>
                                <span className="font-semibold">{displayStatus.label}: </span>
                                {displayStatus.description}
                            </span>
                        </p>
                    )}

                    {/* Mã QR check-in: chỉ dành cho sự kiện offline có bán vé */}
                    {showQr && (
                        <div className="flex flex-col items-center gap-2 rounded-xl border border-gray-200 bg-white p-4">
                            <img
                                src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                                    qrValue
                                )}`}
                                alt={`QR vé ${ticket.ticketCode || ""}`}
                                className="h-44 w-44 rounded-lg bg-white object-contain p-2"
                            />
                            <p className="text-xs font-medium text-gray-700">
                                Xuất trình mã này tại cổng check-in
                            </p>
                        </div>
                    )}
                </div>
            )}
        </DetailPanel>
    );
}
