import { Link } from "react-router-dom";
import { Calendar, MapPin } from "lucide-react";

import { formatResalePrice } from "../constants/resaleConstants";

function ResaleImage({ src, alt, className = "" }) {
    if (!src) {
        return (
            <div
                className={`flex items-center justify-center bg-gray-100 text-xs font-medium text-gray-400 ${className}`}
            >
                VTICKET
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            loading="lazy"
            className={`object-cover object-center transition duration-500 group-hover:scale-105 ${className}`}
        />
    );
}

function ResaleBadge({ children, className = "" }) {
    return (
        <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${className}`}
        >
            {children}
        </span>
    );
}

function ResaleMeta({ icon: Icon, children, className = "", multiline = false }) {
    return (
        <p className={`flex items-start gap-1.5 ${className}`}>
            <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-400" />
            <span
                className={`min-w-0 ${
                    multiline
                        ? "whitespace-normal break-words leading-relaxed"
                        : "truncate"
                }`}
            >
                {children}
            </span>
        </p>
    );
}

function formatDate(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("vi-VN", {
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}

export default function EventResaleCard({ event }) {
    const eventUrl = event.slug
        ? `/resales/${encodeURIComponent(event.slug)}`
        : `/resales/e-${encodeURIComponent(event.id)}`;
    const resaleCount = Number(event.resaleCount) || 0;
    const mobileImage = event.thumbnailUrl || event.bannerUrl;
    const desktopImage = event.bannerUrl || event.thumbnailUrl;

    return (
        <Link
            to={eventUrl}
            className="group flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition duration-300 hover:border-blue-300 hover:shadow-md"
        >
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-gray-100 sm:aspect-video">
                <ResaleImage
                    src={mobileImage}
                    alt={event.name}
                    className="absolute inset-0 h-full w-full sm:hidden"
                />
                <ResaleImage
                    src={desktopImage}
                    alt={event.name}
                    className="absolute inset-0 hidden h-full w-full sm:block"
                />

                <div className="absolute left-3 top-3">
                    <ResaleBadge className="bg-amber-500/95 text-white">
                        Vé bán lại
                    </ResaleBadge>
                </div>
                {resaleCount > 0 && (
                    <div className="absolute right-3 top-3">
                        <ResaleBadge className="bg-white/90 text-gray-900">
                            {resaleCount} vé
                        </ResaleBadge>
                    </div>
                )}
            </div>

            <div className="flex flex-1 flex-col p-5">
                <ResaleMeta
                    icon={Calendar}
                    className="mb-2 text-xs font-medium text-blue-600 [&_svg]:text-blue-600"
                >
                    {formatDate(event.startAt)}
                </ResaleMeta>

                <h3 className="line-clamp-2 text-base font-semibold text-gray-900 transition group-hover:text-blue-600">
                    {event.name}
                </h3>

                <div className="mt-2.5 space-y-1.5 text-xs text-gray-500">
                    <ResaleMeta icon={MapPin} multiline>
                        {event.location || "Đang cập nhật địa điểm"}
                    </ResaleMeta>
                </div>

                <div className="mt-auto flex items-center justify-between gap-3 border-t border-gray-100 pt-4">
                    <span className="text-sm font-semibold text-rose-600">
                        {event.resaleMinPrice != null
                            ? `Từ ${formatResalePrice(event.resaleMinPrice)}`
                            : "Liên hệ"}
                    </span>
                    <span className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white transition group-hover:bg-blue-700">
                        Xem vé bán lại
                    </span>
                </div>
            </div>
        </Link>
    );
}
