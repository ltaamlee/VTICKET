import { Map as MapIcon } from "lucide-react";

import SeatMapPreview from "../../../organizer/seatmaps/components/SeatMapPreview";

/**
 * EventSeatMapPreview - Sơ đồ chỗ ngồi do BTC thiết kế.
 */
export default function EventSeatMapPreview({ seatMap }) {
    // Sự kiện không gắn sơ đồ ghế (vé tự do/online): không render khối
    // sơ đồ trống, để tab vé chỉ còn suất diễn + hạng vé.
    if (!seatMap) {
        return null;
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
