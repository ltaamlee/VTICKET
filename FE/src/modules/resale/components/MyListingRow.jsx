import { Link } from "react-router-dom";
import { Ticket } from "lucide-react";

import { Badge } from "../../../components/common/badge/Badge";
import { ResaleStatusBadge } from "./ResaleTable";
import {
    formatResaleDateTime,
    formatVND,
    getResaleEventDate,
} from "../constants/resaleConstants";

export default function MyListingRow({ listing, mode, onCancel, cancelling = false }) {
    const ticket = listing?.ticket || {};
    const event = ticket.event || {};
    const ticketType = ticket.ticketType || {};
    const eventDate = getResaleEventDate(listing);

    return (
        <div className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-4 transition hover:border-blue-300 sm:flex-row sm:items-center">
            <div className="relative aspect-[3/4] w-full shrink-0 overflow-hidden rounded-lg bg-gray-100 sm:h-24 sm:w-20 sm:aspect-auto">
                {event.thumbnailUrl ? (
                    <img
                        src={event.thumbnailUrl}
                        alt={event.name || "Sự kiện"}
                        className="absolute inset-0 h-full w-full object-cover"
                        loading="lazy"
                    />
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-gray-300">
                        <Ticket className="h-7 w-7" />
                    </div>
                )}
            </div>

            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    <ResaleStatusBadge status={listing.status} />
                    <Badge tone={mode === "selling" ? "warning" : "success"} size="xs">
                        {mode === "selling" ? "Người bán" : "Người mua"}
                    </Badge>
                </div>
                <Link
                    to={`/resales/${listing.id}`}
                    className="mt-1 block truncate text-base font-semibold text-gray-900 hover:text-blue-600"
                >
                    {event.name || "Sự kiện"}
                </Link>
                <p className="mt-0.5 truncate text-xs text-gray-500">
                    {ticketType.name || "Vé điện tử"}
                    {ticket.seat?.zone?.code || ticket.seat?.zone?.name ? ` · ${ticket.seat.zone.code || ticket.seat.zone.name}` : ""}
                    {eventDate ? ` · ${formatResaleDateTime(eventDate)}` : ""}
                </p>
            </div>

            <div className="shrink-0 text-right">
                <p className="text-lg font-bold text-rose-600">{formatVND(listing.price)}</p>
                <p className="text-[11px] text-gray-400">
                    Cập nhật {formatResaleDateTime(listing.updatedAt || listing.createdAt)}
                </p>
                <div className="mt-1 flex items-center justify-end gap-3">
                    {mode === "selling" && listing.status === "AVAILABLE" && onCancel && (
                        <button
                            type="button"
                            onClick={() => onCancel(listing)}
                            disabled={cancelling}
                            className="text-xs font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-50"
                        >
                            {cancelling ? "Đang hủy..." : "Hủy tin"}
                        </button>
                    )}
                    <Link
                        to={`/resales/${listing.id}`}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                        Xem chi tiết
                    </Link>
                </div>
            </div>
        </div>
    );
}
