export default function StatCard({
    label,
    value,
    icon: Icon,
    bg = "bg-white",
    iconBg = "bg-navy-600",
    iconColor = "text-white",
    loading = false,
    formatValue,
    detail,
    className = "",
}) {
    const displayValue = loading
        ? "..."
        : formatValue
          ? formatValue(value ?? 0)
          : (value ?? 0).toLocaleString("vi-VN");

    return (
        <div
            className={`relative flex min-h-[108px] w-full flex-col justify-between overflow-hidden rounded-xl p-3 shadow-[0_2px_5px_rgba(0,0,0,0.10)] ${bg} ${className}`}
        >
            {/* Header */}
            <div className="flex items-center justify-between gap-2">
                <p
                    className="min-w-0 flex-1 truncate font-nav text-[13px] font-semibold leading-tight text-navy-600"
                    title={label}
                >
                    {label}
                </p>

                {Icon && (
                    <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${iconBg} ${iconColor}`}
                    >
                        <Icon
                            size={16}
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                    </div>
                )}
            </div>

            {/* Value */}
            <div className="mt-2">
                <p className="truncate font-sans text-2xl font-semibold leading-none tracking-tight text-black">
                    {displayValue}
                </p>

                {detail && (
                    <p className="mt-1 truncate text-[11px] text-slate-500" title={String(detail)}>
                        {detail}
                    </p>
                )}
            </div>
        </div>
    );
}