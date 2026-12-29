import { useState } from "react";
import { Link } from "react-router-dom";
import {
    Calendar,
    CalendarClock,
    MapPin,
    Share2,
    Check,
    Building2,
    CheckCircle2,
    ArrowLeft,
    Ticket,
} from "lucide-react";
import LocationLink from "../../../../components/common/LocationLink";
import { extractLocationUrl } from "../../../../utils/eventLocation";

import EventBadge from "../common/EventBadge";
import { formatVND } from "../../../../utils/formatCurrency";

function formatDateRange(start, end) {
    if (!start) return "";

    const startDate = new Date(start);

    const time = startDate.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
    });

    const date = startDate.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });

    if (!end) return `${time}, ${date}`;

    const endTime = new Date(end).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
    });

    return `${time} - ${endTime}, ${date}`;
}

function getLocationTitle(location) {
    if (!location) return "Địa điểm đang cập nhật";

    const parts = location.split(",");

    return parts.length > 1
        ? parts.slice(0, 2).join(",").trim()
        : location;
}

function getLocationSubtitle(location) {
    if (!location) return "";

    const parts = location.split(",");

    return parts.length > 2
        ? parts.slice(2).join(",").trim()
        : "";
}

function formatEventPrice(priceRange) {
    if (
        !priceRange ||
        priceRange.isFree ||
        (priceRange.minPrice === 0 && priceRange.maxPrice === 0)
    ) {
        return "Miễn phí";
    }

    return formatVND(priceRange.minPrice, false);
}

export default function EventDetailHeader({
    event,
    onBuyClick,
    canBuy = true,
    blocked = false,
}) {
    const [copied, setCopied] = useState(false);

    if (!event) return null;

    const isSoldOut = event.ticketStatus === "SOLD_OUT";
    const isEnded = event.ticketStatus === "ENDED";
    const isUnannounced = event.ticketStatus === "UNANNOUNCED";

    const sessionCount = event.sessions?.length || 0;

    const isBuyDisabled =
        !canBuy || blocked || isSoldOut || isEnded || isUnannounced;

    const handleShare = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);

            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch {
            setCopied(false);
        }
    };

    return (
        <section className="bg-slate-100 py-8 sm:py-12">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

                {/* Navigation */}
                <div className="mb-6 flex items-center justify-between">
                    <Link
                        to="/events"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:text-blue-600"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Quay lại danh sách sự kiện
                    </Link>

                    <button
                        type="button"
                        onClick={handleShare}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:border-blue-200 hover:text-blue-600"
                    >
                        {copied ? (
                            <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                Đã sao chép
                            </>
                        ) : (
                            <>
                                <Share2 className="h-3.5 w-3.5" />
                                Chia sẻ
                            </>
                        )}
                    </button>
                </div>

                {/* Ticket Layout */}
                <div className="ticket-shell grid grid-cols-1 items-stretch lg:grid-cols-[minmax(0,1fr)_480px]">

                    {/* Banner */}
                    <div className="relative aspect-[16/9] min-w-0 overflow-hidden bg-transparent lg:aspect-auto lg:min-h-[420px]">
                        <img
                            src={event.bannerUrl || event.thumbnailUrl}
                            alt={event.name}
                            className="absolute inset-0 h-full w-full object-cover"
                        />
                    </div>

                    {/* Event Information */}
                    <div className="flex min-w-0 flex-col justify-between bg-white p-6 sm:p-8">

                        <div className="space-y-4">

                            {/* Status and Category */}
                            <div className="flex flex-wrap items-center gap-2">
                                <EventBadge
                                    status={event.ticketStatus}
                                    size="sm"
                                />

                                {event.category && (
                                    <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600 ring-1 ring-rose-100">
                                        {event.category.name}
                                    </span>
                                )}
                            </div>

                            {/* Event Name */}
                            <h1 className="text-xl font-black uppercase leading-snug tracking-tight text-slate-900 sm:text-2xl">
                                {event.name}
                            </h1>

                            {/* Event Details */}
                            <div className="space-y-3 pt-1">

                                {/* Date */}
                                <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
                                    <Calendar className="h-4 w-4 shrink-0 text-rose-400" />
                                    <span>
                                        {formatDateRange(
                                            event.startAt,
                                            event.endAt
                                        )}
                                    </span>
                                </div>

                                {/* Sessions */}
                                {sessionCount > 0 && (
                                    <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
                                        <CalendarClock className="h-4 w-4 shrink-0 text-rose-400" />
                                        <span>
                                            {sessionCount} suất diễn
                                        </span>
                                    </div>
                                )}

                                {/* Location */}
                                <div className="flex items-start gap-2.5 text-sm">
                                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />

                                    <div className="min-w-0 space-y-0.5">
                                        {extractLocationUrl(event.location) ? (
                                            <LocationLink
                                                location={event.location}
                                                className="inline-flex items-center gap-1.5 font-bold text-blue-600 hover:underline break-all"
                                            />
                                        ) : (
                                            <>
                                                <span className="block font-bold text-slate-900">
                                                    {getLocationTitle(event.location)}
                                                </span>

                                                {getLocationSubtitle(event.location) && (
                                                    <span className="block text-xs leading-relaxed text-slate-500">
                                                        {getLocationSubtitle(event.location)}
                                                    </span>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Organizer */}
                                {event.organizer && (
                                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-600">
                                        <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />

                                        <span>
                                            Đơn vị tổ chức:{" "}
                                            <strong className="font-semibold text-slate-800">
                                                {event.organizer.name}
                                            </strong>
                                        </span>

                                        {event.organizer.isVerified && (
                                            <CheckCircle2
                                                className="h-3.5 w-3.5 text-rose-500"
                                                title="Đã xác minh"
                                            />
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Price and Buy Button */}
                        <div className="mt-6 border-t border-slate-200 pt-6">

                            <div className="mb-3.5 flex items-baseline gap-1.5">
                                <span className="text-sm font-medium text-slate-500">
                                    Giá từ
                                </span>

                                <span className="text-2xl font-black tracking-tight text-rose-500 sm:text-3xl">
                                    {formatEventPrice(event.priceRange)}
                                </span>
                            </div>

                            <button
                                type="button"
                                disabled={isBuyDisabled}
                                onClick={onBuyClick}
                                className={`flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-base font-bold transition ${
                                    isBuyDisabled
                                        ? "cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400"
                                        : "cursor-pointer bg-rose-500 text-white shadow-md shadow-rose-500/20 hover:bg-rose-600 active:scale-[0.99]"
                                }`}
                            >
                                <Ticket className="h-5 w-5" />

                                <span>
                                    {!canBuy
                                        ? "Chỉ khách hàng được mua vé"
                                        : blocked
                                            ? "Cần xử lý lượt mua trước"
                                            : isSoldOut
                                                ? "Đã hết vé"
                                                : isEnded
                                                    ? "Sự kiện đã kết thúc"
                                                    : isUnannounced
                                                        ? "Chưa công bố mở bán"
                                                        : "Mua vé ngay"}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
