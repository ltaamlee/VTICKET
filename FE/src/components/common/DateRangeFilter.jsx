import { CalendarDays } from "lucide-react";

const dateFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});

const getToday = () => dateFormatter.format(new Date());

const addDays = (date, amount) => {
    const [year, month, day] = date.split("-").map(Number);
    const result = new Date(Date.UTC(year, month - 1, day + amount));

    return result.toISOString().slice(0, 10);
};

export const getDefaultDateRange = (days = 7) => {
    const endDate = getToday();

    return {
        startDate: addDays(endDate, 1 - days),
        endDate,
    };
};

export default function DateRangeFilter({ value, onChange }) {
    const today = getToday();
    const startDate = value?.startDate || "";
    const endDate = value?.endDate || "";

    const handlePreset = (days) => {
        onChange?.(getDefaultDateRange(days));
    };

    const handleThisMonth = () => {
        onChange?.({
            startDate: `${today.slice(0, 8)}01`,
            endDate: today,
        });
    };

    const isActive = (days) => {
        const range = getDefaultDateRange(days);

        return (
            startDate === range.startDate &&
            endDate === range.endDate
        );
    };

    const isThisMonth =
        startDate === `${today.slice(0, 8)}01` &&
        endDate === today;

    const buttonClass = (active) =>
        `rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
            active
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
        }`;

    return (
        <div className="flex min-w-0 flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-xs">
            <div className="flex shrink-0 items-center gap-1.5 pr-1 text-xs font-semibold text-slate-500">
                <CalendarDays className="h-4 w-4 text-indigo-600" />
                <span className="whitespace-nowrap">Khoảng ngày</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
                <button
                    type="button"
                    onClick={() => handlePreset(1)}
                    className={buttonClass(isActive(1))}
                >
                    Hôm nay
                </button>

                <button
                    type="button"
                    onClick={() => handlePreset(7)}
                    className={buttonClass(isActive(7))}
                >
                    7 ngày
                </button>

                <button
                    type="button"
                    onClick={() => handlePreset(30)}
                    className={buttonClass(isActive(30))}
                >
                    30 ngày
                </button>

                <button
                    type="button"
                    onClick={handleThisMonth}
                    className={buttonClass(isThisMonth)}
                >
                    Tháng này
                </button>
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-2 border-l border-slate-200 pl-2">
                <input
                    type="date"
                    aria-label="Từ ngày"
                    value={startDate}
                    max={endDate || undefined}
                    onChange={(e) => {
                        const date = e.target.value;
                        if (!date) return;

                        onChange?.({
                            startDate: date,
                            endDate: endDate && date > endDate ? date : endDate,
                        });
                    }}
                    className="w-[7.5rem] shrink-0 rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-700 outline-none focus:border-indigo-500"
                />

                <span className="text-xs text-slate-400">→</span>

                <input
                    type="date"
                    aria-label="Đến ngày"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(e) => {
                        const date = e.target.value;
                        if (!date) return;

                        onChange?.({
                            startDate: startDate && date < startDate ? date : startDate,
                            endDate: date,
                        });
                    }}
                    className="w-[7.5rem] shrink-0 rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-700 outline-none focus:border-indigo-500"
                />
            </div>
        </div>
    );
}
