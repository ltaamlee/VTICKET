import { formatVND } from "../../../utils/formatCurrency";

import { Calendar, MapPin } from "lucide-react";

export default function ChatEventCard({ event }) {
  const href = `/events/${event.slug || event.id}`;
  const priceText =
    event.minPrice != null
      ? formatVND(event.minPrice).trim()
      : "Xem chi tiết";

  return (
    <a
      href={href}
      className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors text-left"
    >
      {event.banner ? (
        <img
          src={event.banner}
          alt={event.title}
          className="w-12 h-12 rounded-lg object-cover shrink-0 bg-slate-100"
        />
      ) : (
        <div className="w-12 h-12 rounded-lg bg-slate-100 shrink-0" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-slate-900 truncate">{event.title}</p>
        {event.location && (
          <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate mt-0.5">
            <MapPin className="w-3 h-3 shrink-0" />
            <span className="truncate">{event.location}</span>
          </p>
        )}
        <div className="flex items-center justify-between mt-1">
          <span className="text-[11px] font-medium text-indigo-600">{priceText}</span>
          {event.startTime && (
            <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
              <Calendar className="w-2.5 h-2.5" />
              {new Date(event.startTime).toLocaleDateString("vi-VN")}
            </span>
          )}
        </div>
      </div>
    </a>
  );
}

