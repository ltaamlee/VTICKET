import { Link } from "react-router-dom";
import {
    Clock,
    MapPin,
    Ticket,
    CheckCircle2,
    CalendarDays,
    PartyPopper,
    CalendarCheck,
} from "lucide-react";

import { formatResalePrice } from "../../resale/constants/resaleConstants";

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
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}

/**
 * OwnedTicketCard - Thẻ vé cá nhân trong trang "Vé của tôi".
 * Chỉ hiển thị thông tin vé đã mua + mã QR check-in.
 * Việc bán lại đã có modal riêng ở trang sàn vé bán lại nên không đặt ở đây.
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

    return (
        <div className="group overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition duration-300 hover:border-blue-200 hover:shadow-md">
            <div className="flex flex-col sm:flex-row">
                {/* Cột trái: ảnh sự kiện cố định kích thước + ngày */}
                <div className="relative h-40 w-full shrink-0 overflow-hidden bg-gray-100 sm:h-auto sm:w-52">
                    {event.thumbnailUrl ? (
                        <img
                            src={event.thumbnailUrl}
                            alt={event.name || "Sự kiện"}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                            loading="lazy"
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 text-gray-300">
                            <Ticket className="h-10 w-10" />
                        </div>
                    )}

                    {eventDate && (
                        <div className="absolute left-3 top-3 flex w-12 flex-col items-center rounded-xl bg-white/95 px-2 py-1.5 text-center shadow-md backdrop-blur">
                            <span className="text-lg font-extrabold leading-none text-gray-900">
                                {eventDate.getDate()}
                            </span>
                            <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                                Th{eventDate.getMonth() + 1}
                            </span>
                        </div>
                    )}
                </div>

                {/* Cột phải: nội dung */}
                <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
                    <div className="min-w-0 flex-1">
                        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                            <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${phase.className}`}
                            >
                                <PhaseIcon className="h-3 w-3" />
                                {phase.label}
                            </span>
                            {isCheckedIn && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">
                                    <CheckCircle2 className="h-3 w-3" />
                                    Đã check-in
                                </span>
                            )}
                        </div>

                        <Link
                            to={`/events/${event.id}`}
                            className="line-clamp-2 text-base font-bold text-gray-900 transition hover:text-blue-600"
                        >
                            {event.name || "Sự kiện"}
                        </Link>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-gray-500">
                            <span>{ticketType.name || "Vé điện tử"}</span>
                            {seat && (
                                <span className="rounded-md bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] text-gray-600">
                                    Ghế {seat.rowLabel}
                                    {seat.seatNumber}
                                </span>
                            )}
                        </p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                        {eventDateValue && (
                            <span className="flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5 text-gray-400" />
                                {formatEventDateTime(eventDateValue)}
                            </span>
                        )}
                        {event.location && (
                            <span className="flex min-w-0 items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                                <span className="line-clamp-1">{event.location}</span>
                            </span>
                        )}
                    </div>

                    <div className="mt-auto pt-4">
                        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-gray-100 pt-3">
                            <div>
                                <p className="text-[11px] font-medium text-gray-400">Giá vé</p>
                                <p className="text-base font-bold text-gray-900">
                                    {formatResalePrice(ticketType.price)}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => onView?.(ticket)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 transition hover:border-blue-300 hover:text-blue-600"
                            >
                                <Ticket className="h-3.5 w-3.5" />
                                Chi tiết vé
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
