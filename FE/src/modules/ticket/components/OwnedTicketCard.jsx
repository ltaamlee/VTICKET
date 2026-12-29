import { Link } from "react-router-dom";
import { MapPin, Ticket, CheckCircle2, CalendarDays, PartyPopper, CalendarCheck, ArrowUpRight } from "lucide-react";

// Trạng thái diễn ra của sự kiện đi kèm vé.
const EVENT_PHASE = {
    UPCOMING: {
        label: "Sắp diễn ra",
        icon: CalendarDays,
        className: "bg-blue-50 text-blue-700 border-blue-200",
    },
    ONGOING: {
        label: "Đang diễn ra",
        icon: PartyPopper,
        className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    ENDED: {
        label: "Đã kết thúc",
        icon: CalendarCheck,
        className: "bg-gray-100 text-gray-600 border-gray-200",
    },
};

function formatEventDateTime(value) {
    if (!value) return "";
    return new Date(value).toLocaleString("vi-VN", {
        weekday: "long",
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}

/**
 * OwnedTicketCard - Một dòng vé trong trang "Vé của tôi".
 * Bố cục ngang gọn: ảnh nhỏ, tên sự kiện + thời gian, địa điểm + ghế, nút xem chi tiết.
 */
export default function OwnedTicketCard({ ticket, onView }) {
    if (!ticket) return null;

    const event = ticket.event || {};
    const ticketType = ticket.ticketType || {};
    const seat = ticket.seat;

    const eventDateValue = ticketType.session?.startAt || event.startAt;
    const eventDate = eventDateValue ? new Date(eventDateValue) : null;

    const isCheckedIn = ticket.status === "CHECKED_IN" || Boolean(ticket.checkInAt);

    // Giai đoạn sự kiện: ưu tiên cờ từ BE, dự phòng suy luận theo thời gian.
    const phaseKey =
        ticket.eventPhase ||
        (event.endAt && new Date(event.endAt) < new Date()
            ? "ENDED"
            : eventDate && eventDate <= new Date()
                ? "ONGOING"
                : "UPCOMING");
    const phase = EVENT_PHASE[phaseKey] || EVENT_PHASE.UPCOMING;
    const PhaseIcon = phase.icon;
    // Chưa tới giờ diễn ra thì chỉ hiển thị thời gian, không gắn nhãn "Sắp diễn ra".
    const showPhase = phaseKey !== "UPCOMING";

    const seatText = seat ? [seat.zone?.code || seat.zone?.name, `Ghế ${seat.rowLabel}${seat.seatNumber}`].filter(Boolean).join(" · ") : "";

    return (
        <div className="group flex flex-col gap-5 rounded-lg border border-gray-200 bg-white p-5 transition hover:border-gray-300 sm:flex-row sm:items-center sm:gap-6">
            {/* Ảnh sự kiện - giữ đúng tỉ lệ thumbnail 3:4 */}
            <div className="relative aspect-[3/4] w-full shrink-0 overflow-hidden rounded-md bg-gray-100 sm:w-36">
                {event.thumbnailUrl ? (
                    <img
                        src={event.thumbnailUrl}
                        alt={event.name || "Sự kiện"}
                        className="absolute inset-0 h-full w-full object-cover object-center"
                        loading="lazy"
                    />
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-gray-100 text-gray-300">
                        <Ticket className="h-8 w-8" />
                    </div>
                )}
            </div>

            {/* Thông tin chính */}
            <div className="min-w-0 flex-1">
                <Link
                    to={`/events/${event.id}`}
                    className="block truncate text-xl font-bold text-gray-900 transition hover:text-blue-600"
                >
                    {event.name || "Sự kiện"}
                </Link>
                <p className="mt-1 text-sm font-medium text-gray-600">
                    {formatEventDateTime(eventDateValue) || "Chưa cập nhật thời gian"}
                </p>
                <div className="mt-2 space-y-1 text-sm text-gray-600">
                    <p className="flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 shrink-0 text-gray-400" />
                        <span className="truncate">{event.location || "Chưa cập nhật địa điểm"}</span>
                    </p>
                </div>
            </div>

            {/* Trạng thái + hành động */}
            <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                <div className="flex flex-wrap items-center gap-1.5">
                    {showPhase && (
                        <span className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold ${phase.className}`}>
                            <PhaseIcon className="h-3 w-3" />
                            {phase.label}
                        </span>
                    )}
                    {isCheckedIn && (
                        <span className="inline-flex items-center gap-1 rounded border border-gray-200 bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">
                            <CheckCircle2 className="h-3 w-3" />
                            Đã check-in
                        </span>
                    )}
                    {ticket.isOnResale && (
                        <span className="inline-flex items-center rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                            Đang bán lại
                        </span>
                    )}
                    {ticket.isResaleSold && (
                        <span className="inline-flex items-center rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Vé đã mua lại
                        </span>
                    )}
                </div>
                <button
                    type="button"
                    onClick={() => onView?.(ticket)}
                    className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:border-gray-900 hover:text-gray-900"
                >
                    Xem chi tiết
                    <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
            </div>
        </div>
    );
}
