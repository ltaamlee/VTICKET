import { useState } from "react";
import {
    formatResaleDateTime,
    formatVND,
    getResaleQuantity,
} from "../constants/resaleConstants";
import ResaleListingModal from "./ResaleListingModal";

export default function ResaleCard({ listing, onCancel, onPurchase, busy = false }) {
    const [detailOpen, setDetailOpen] = useState(false);
    const ticket = listing.ticket || {};
    const ticketType = ticket.ticketType || {};
    const seat = ticket.seat;
    const sessionStart = ticketType.session?.startAt;
    const seatLabel = seat
        ? `${seat.rowLabel || ""}${seat.seatNumber || ""}${
              seat.zone?.code || seat.zone?.name ? ` · ${seat.zone.code || seat.zone.name}` : ""
          }`
        : "";
    const quantity = getResaleQuantity(listing);

    return (
        <>
            <div className="flex aspect-[3/4] w-[200px] max-w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md">
                <div className="flex shrink-0 items-center gap-2 bg-rose-600 px-4 py-3 text-white">
                    <span className="truncate text-sm font-bold uppercase tracking-wide">
                        HẠNG VÉ: {ticketType.name || "-"}
                    </span>
                </div>

                <div className="flex min-h-0 flex-1 flex-col justify-between gap-2 overflow-y-auto p-3.5">
                    <div className="grid grid-cols-[62px_1fr] gap-x-2 gap-y-2 text-[11px]">
                        <span className="text-slate-400">Số lượng</span>
                        <span className="font-semibold text-slate-900">{quantity} vé</span>
                        <span className="text-slate-400">Suất diễn</span>
                        <span className="truncate font-semibold text-slate-900">
                            {formatResaleDateTime(sessionStart)}
                        </span>
                        {seatLabel && (
                            <>
                                <span className="text-slate-400">Khu vực</span>
                                <span className="truncate font-semibold text-slate-900">
                                    {seatLabel}
                                </span>
                            </>
                        )}
                    </div>

                    <div className="border-t border-slate-100 pt-2.5">
                        <div className="truncate text-[10px] font-medium text-slate-400">
                            Giá bán mỗi vé
                        </div>
                        <div className="truncate text-lg font-black text-emerald-600">
                            {formatVND(listing.price)}
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => setDetailOpen(true)}
                            className="flex-1 rounded-lg border border-slate-200 px-2 py-2 text-[11px] font-semibold text-slate-600 transition hover:border-rose-300 hover:text-rose-600"
                        >
                            Chi tiết
                        </button>
                        {onPurchase && listing.status === "AVAILABLE" && (
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => onPurchase(listing)}
                                className="flex-1 rounded-lg bg-rose-600 px-2 py-2 text-[11px] font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Mua ngay
                            </button>
                        )}
                        {onCancel && listing.status === "AVAILABLE" && (
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => onCancel(listing)}
                                className="flex-1 rounded-lg border border-slate-200 px-2 py-2 text-[11px] font-semibold text-slate-600 transition hover:border-rose-300 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Hủy
                            </button>
                        )}
                    </div>
                </div>
            </div>
            {detailOpen && (
                <ResaleListingModal listing={listing} onClose={() => setDetailOpen(false)} />
            )}
        </>
    );
}
