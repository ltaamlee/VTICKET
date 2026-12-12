const SIZE = 56;
const STROKE = 7;

/**
 * Thẻ thống kê dạng donut chart: giá trị lớn + vòng tròn tiến độ kèm phần trăm.
 *
 * @param {string} label - Tiêu đề thẻ.
 * @param {number|string} value - Giá trị chính hiển thị.
 * @param {number} percent - Phần trăm (0 - 100) cho vòng donut.
 * @param {string} detail - Dòng mô tả nhỏ phía dưới giá trị.
 * @param {string} color - Màu của vòng donut và phần trăm ở giữa.
 * @param {string} trackColor - Màu nền của vòng donut.
 * @param {boolean} loading - Hiển thị trạng thái đang tải.
 * @param {(value: any) => string} formatValue - Hàm định dạng giá trị.
 */
export default function DonutStatCard({
    label,
    value,
    percent = 0,
    detail,
    color = "var(--primary-color, #2563eb)",
    trackColor = "#e2e8f0",
    loading = false,
    formatValue,
    className = "",
}) {
    const numericPercent = Number(percent);
    const safePercent = Number.isFinite(numericPercent)
        ? Math.min(100, Math.max(0, numericPercent))
        : 0;

    const radius = (SIZE - STROKE) / 2;
    const circumference = 2 * Math.PI * radius;
    const dash = (safePercent / 100) * circumference;

    const displayValue = loading
        ? "..."
        : formatValue
            ? formatValue(value ?? 0)
            : (value ?? 0).toLocaleString("vi-VN");

    return (
        <div
            className={`flex min-h-[108px] w-full items-center justify-between gap-3 overflow-hidden rounded-xl bg-white p-3 shadow-[0_2px_5px_rgba(0,0,0,0.10)] ${className}`}
        >
            <div className="min-w-0 flex-1">
                <p
                    className="truncate font-nav text-[13px] font-semibold leading-tight text-navy-600"
                    title={label}
                >
                    {label}
                </p>

                <p className="mt-2 truncate font-sans text-2xl font-semibold leading-none tracking-tight text-black">
                    {displayValue}
                </p>

                {detail && (
                    <p
                        className="mt-1 truncate text-[11px] text-slate-500"
                        title={String(detail)}
                    >
                        {detail}
                    </p>
                )}
            </div>

            <div
                className="relative shrink-0"
                style={{ width: SIZE, height: SIZE }}
            >
                <svg
                    width={SIZE}
                    height={SIZE}
                    viewBox={`0 0 ${SIZE} ${SIZE}`}
                    className="-rotate-90"
                    role="img"
                    aria-label={`${label}: ${Math.round(safePercent)}%`}
                >
                    <circle
                        cx={SIZE / 2}
                        cy={SIZE / 2}
                        r={radius}
                        fill="none"
                        stroke={trackColor}
                        strokeWidth={STROKE}
                    />
                    <circle
                        cx={SIZE / 2}
                        cy={SIZE / 2}
                        r={radius}
                        fill="none"
                        stroke={color}
                        strokeWidth={STROKE}
                        strokeLinecap="round"
                        strokeDasharray={`${dash} ${circumference - dash}`}
                        className="transition-[stroke-dasharray] duration-500"
                    />
                </svg>

                <span
                    className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold"
                    style={{ color }}
                >
                    {loading ? "..." : `${Math.round(safePercent)}%`}
                </span>
            </div>
        </div>
    );
}
