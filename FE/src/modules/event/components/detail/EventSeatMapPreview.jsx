import { Map as MapIcon } from "lucide-react";

import SeatMapPreview from "../../../organizer/seatmaps/components/SeatMapPreview";

/**
 * EventSeatMapPreview - Sơ đồ chỗ ngồi do BTC thiết kế.
 */
export default function EventSeatMapPreview({ seatMap }) {
    if (!seatMap) {
        return (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                <MapIcon className="mx-auto h-10 w-10 text-slate-300" />
                <h3 className="mt-3 text-base font-bold text-slate-900">
                    Không áp dụng sơ đồ chỗ ngồi
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                    Sự kiện này phát hành vé tự do hoặc không phân chia vị trí cố định.
                </p>
            </div>
        );
    }

    const zones = seatMap.zones || [];

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                    <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                        <MapIcon className="h-4.5 w-4.5 text-blue-600" />
                        Sơ đồ sự kiện
                    </h2>
                </div>
            </div>

            <SeatMapPreview
                seatMap={seatMap}
                className="border-0 shadow-none"
                showCapacity={false}
            />
        </div>
    );
}
