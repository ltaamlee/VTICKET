import {
    CalendarDays,
    Clock,
    MapPin,
    Ticket as TicketIcon,
    CheckCircle2,
    Repeat2,
    Ban,
} from "lucide-react";

import DetailPanel from "../../../components/common/form/DetailPanel";
import { formatResalePrice } from "../../resale/constants/resaleConstants";

function formatDateTime(value) {
    if (!value) return "Chưa cập nhật";
    return new Date(value).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}

function InfoRow({ label, children, mono = false }) {
    return (
        <div className="flex flex-col gap-0.5 border-b border-gray-100 py-2.5 last:border-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
            <span className="shrink-0 text-xs text-gray-500">{label}</span>
            <span
                className={`min-w-0 break-all text-right text-sm font-medium text-gray-800 ${
                    mono ? "font-mono text-xs" : ""
                }`}
            >
                {children ?? "—"}
            </span>
        </div>
    );
}

const PHASE_META = {
    UPCOMING: { label: "Sắp diễn ra", className: "bg-blue-50 text-blue-700" },
    ONGOING: { label: "Đang diễn ra", className: "bg-emerald-50 text-emerald-700" },
    ENDED: { label: "Đã kết thúc", className: "bg-gray-100 text-gray-600" },
};

/**
 * TicketDetailModal - Modal xem chi tiết một vé đã mua (kèm mã QR check-in).
 */
export default function TicketDetailModal({ ticket, onClose }) {
    if (!ticket) return null;

    const event = ticket.event || {};
    const ticketType = ticket.ticketType || {};
    const seat = ticket.seat;
    const resale = ticket.resale;

    const eventDate = ticketType.session?.startAt || event.startAt;
    const phase = PHASE_META[ticket.eventPhase] || PHASE_META.UPCOMING;

    const isCheckedIn =
        ticket.status === "CHECKED_IN" || Boolean(ticket.checkInAt);
    const isOnResale = Boolean(resale && resale.status === "AVAILABLE");
    const isResaleSold = Boolean(resale && resale.status === "SOLD");

    const qrValue = ticket.qrToken || ticket.ticketCode || ticket.id;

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
            <div className="space-y-4 text-sm">
                {/* Trạng thái */}
                <div className="flex flex-wrap items-center gap-2">
                    <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${phase.className}`}
                    >
                        <CalendarDays className="h-3.5 w-3.5" />
                        {phase.label}
                    </span>

                    {isCheckedIn && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Đã check-in
                        </span>
                    )}
                    {isOnResale && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                            <Repeat2 className="h-3.5 w-3.5" />
                            Đang bán lại
                        </span>
                    )}
                    {isResaleSold && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Đã bán lại
                        </span>
                    )}
                    {!ticket.canResell &&
                        !isOnResale &&
                        !isResaleSold &&
                        !isCheckedIn && (
                            <span
                                title={ticket.resaleBlockedReason || undefined}
                                className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-500"
                            >
                                <Ban className="h-3.5 w-3.5" />
                                Không thể bán lại
                            </span>
                        )}
                </div>

                {!ticket.canResell &&
                    !isOnResale &&
                    !isResaleSold &&
                    !isCheckedIn &&
                    ticket.resaleBlockedReason && (
                        <p className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-500">
                            {ticket.resaleBlockedReason}
                        </p>
                    )}

                {/* Thông tin sự kiện / vé */}
                <div className="rounded-xl border border-gray-100 px-4">
                    <InfoRow label="Sự kiện">{event.name || "—"}</InfoRow>
                    <InfoRow label="Hạng vé">
                        {ticketType.name || "Vé điện tử"}
                    </InfoRow>
                    {seat && (
                        <InfoRow label="Ghế">
                            {seat.rowLabel}
                            {seat.seatNumber}
                        </InfoRow>
                    )}
                    <InfoRow label="Thời gian">
                        <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-gray-400" />
                            {formatDateTime(eventDate)}
                        </span>
                    </InfoRow>
                    {event.location && (
                        <InfoRow label="Địa điểm">
                            <span className="inline-flex items-start gap-1.5 text-right">
                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-400" />
                                <span>{event.location}</span>
                            </span>
                        </InfoRow>
                    )}
                    <InfoRow label={isOnResale ? "Giá đang bán lại" : "Giá vé"}>
                        {formatResalePrice(
                            isOnResale ? resale.price : ticketType.price
                        )}
                    </InfoRow>
                    <InfoRow label="Mã vé" mono>
                        {ticket.ticketCode || "—"}
                    </InfoRow>
                    <InfoRow label="Phát hành">
                        {formatDateTime(ticket.issuedAt)}
                    </InfoRow>
                    {ticket.checkInAt && (
                        <InfoRow label="Check-in lúc">
                            {formatDateTime(ticket.checkInAt)}
                        </InfoRow>
                    )}
                </div>

                {/* Mã QR check-in */}
                <div className="flex flex-col items-center gap-2 rounded-xl bg-gray-50 p-4">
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
            </div>
        </DetailPanel>
    );
}
