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
            className={`relative flex h-[177px] w-full flex-col justify-between overflow-hidden rounded-[20px] p-4 shadow-[4px_4px_2px_rgba(0,0,0,0.25)] lg:p-5 ${bg} ${className}`}
        >
            <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 font-nav text-sm font-semibold leading-tight text-navy-600 line-clamp-2 lg:text-base">
                    {label}
                </p>

                {Icon && (
                    <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${iconBg} ${iconColor} shadow-sm lg:h-11 lg:w-11`}
                    >
                        <Icon size={20} strokeWidth={2} aria-hidden="true" />
                    </div>
                )}
            </div>

            <div className="mt-2">
                <p className="font-sans text-3xl font-semibold leading-none tracking-tight text-black lg:text-4xl">
                    {displayValue}
                </p>

                {detail && (
                    <p className="mt-1.5 truncate text-xs text-slate-500">
                        {detail}
                    </p>
                )}
            </div>
        </div>
    );
}
