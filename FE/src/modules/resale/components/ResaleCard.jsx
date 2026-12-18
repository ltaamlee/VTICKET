import { Link } from "react-router-dom";
import { Clock, MapPin, Ticket, UserRound, ArrowRight } from "lucide-react";

import { Badge } from "../../../components/common/badge/Badge";
import {
    getResaleStatus,
    getResaleEventDate,
    formatResalePrice,
} from "../constants/resaleConstants";

/**
 * ResaleCard - Thẻ tin bán vé trên sàn vé bán lại.
 * Lấy cảm hứng từ kiểu vé "cuống vé" của Ticketbox (module ticket).
 */
export default function ResaleCard({
    listing,
    onCancel,
    onPurchase,
    busy = false,
    showActions = false,
}) {
    if (!listing) return null;

    const ticket = listing.ticket || {};
    const event = ticket.event || {};
    const ticketType = ticket.ticketType || {};
    const seat = ticket.seat;
    const status = getResaleStatus(listing.status);
    const eventDate = getResaleEventDate(listing);

    const seller = listing.seller || {};
    const sellerName =
        seller.profile?.fullName || seller.username || "Người dùng VTicket";

    return (
        <div className="group flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition duration-300 hover:border-blue-300 hover:shadow-md sm:flex-row">
            {/* Ngày sự kiện – không dùng gạch đứt nét giữa các phần */}
            {eventDate && (
                <div className="flex shrink-0 items-center justify-center gap-2 bg-blue-50 px-4 py-3 text-center sm:w-28 sm:flex-col sm:gap-0.5 sm:py-5">
                    <span className="text-2xl font-extrabold leading-none text-blue-700 sm:text-3xl">
                        {eventDate.getDate()}
                    </span>
                    <span className="text-xs font-semibold text-blue-700">
                        Tháng {eventDate.getMonth() + 1}
                    </span>
                    <span className="text-xs text-blue-500">
                        {eventDate.getFullYear()}
                    </span>
                </div>
            )}

            {/* Thumbnail sự kiện - khung 3:4 cho điện thoại, dải dọc bên cạnh trên laptop */}
            <div className="relative aspect-[3/4] w-full shrink-0 overflow-hidden bg-gray-100 sm:aspect-auto sm:h-auto sm:w-44">
                {event.thumbnailUrl ? (
                    <img
                        src={event.thumbnailUrl}
                        alt={event.name || "Sự kiện"}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        loading="lazy"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center text-gray-300">
                        <Ticket className="h-10 w-10" />
                    </div>
                )}
            </div>

            {/* Nội dung */}
            <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div className="space-y-2.5">
                    <Link
                        to={`/resales/${listing.id}`}
                        className="line-clamp-2 text-base font-semibold text-gray-900 transition group-hover:text-blue-600"
                    >
                        {event.name || "Sự kiện"}
                    </Link>

                    <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={status.tone} variant="outline">
                            {status.label}
                        </Badge>
                        <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                            {ticketType.name || "Vé điện tử"}
                        </span>
                        {seat && (
                            <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                                Ghế {seat.rowLabel}
                                {seat.seatNumber}
                                {seat.zone?.name ? ` · ${seat.zone.name}` : ""}
                            </span>
                        )}
                    </div>

                    <div className="space-y-1 pt-1 text-xs text-gray-600">
                        {ticketType.session?.startAt && (
                            <p className="flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5 text-gray-400" />
                                {new Date(ticketType.session.startAt).toLocaleString(
                                    "vi-VN"
                                )}
                            </p>
                        )}
                        {event.location && (
                            <p className="flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                                <span className="line-clamp-1">{event.location}</span>
                            </p>
                        )}
                        <p className="flex items-center gap-1.5">
                            <UserRound className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                            Người đăng bán:{" "}
                            <span className="font-semibold text-gray-700">
                                {sellerName}
                            </span>
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
                    <div>
                        <span className="block text-[11px] text-gray-400">
                            Giá bán lại
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-xl font-extrabold text-rose-600 sm:text-2xl">
                                {formatResalePrice(listing.price)}
                            </span>
                        </div>
                    </div>

                    {showActions ? (
                        <div className="flex flex-wrap items-center gap-2">
                            {onPurchase && listing.status === "AVAILABLE" && (
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => onPurchase(listing)}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    Mua ngay
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                            )}
                            {onCancel && listing.status === "AVAILABLE" && (
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => onCancel(listing)}
                                    className="rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 transition hover:border-rose-300 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    Hủy bán
                                </button>
                            )}
                            <Link
                                to={`/resales/${listing.id}`}
                                className="rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 transition hover:border-blue-300 hover:text-blue-600"
                            >
                                Chi tiết
                            </Link>
                        </div>
                    ) : (
                        <Link
                            to={`/resales/${listing.id}`}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700"
                        >
                            Mua ngay
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );
}
