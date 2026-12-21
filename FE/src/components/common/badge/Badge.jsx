const TONES = {
    neutral: {
        soft: "bg-slate-100 text-slate-700",
        outline: "border border-slate-200 bg-white text-slate-700",
        solid: "bg-slate-700 text-white",
        ring: "ring-slate-500/20",
        dot: "bg-slate-500",
    },
    info: {
        soft: "bg-blue-50 text-blue-700",
        outline: "border border-blue-200 bg-blue-50 text-blue-700",
        solid: "bg-blue-600 text-white",
        ring: "ring-blue-600/20",
        dot: "bg-blue-500",
    },
    success: {
        soft: "bg-emerald-50 text-emerald-700",
        outline: "border border-emerald-200 bg-emerald-50 text-emerald-700",
        solid: "bg-emerald-600 text-white",
        ring: "ring-emerald-600/20",
        dot: "bg-emerald-500",
    },
    warning: {
        soft: "bg-amber-50 text-amber-700",
        outline: "border border-amber-200 bg-amber-50 text-amber-700",
        solid: "bg-amber-500 text-white",
        ring: "ring-amber-600/20",
        dot: "bg-amber-500",
    },
    danger: {
        soft: "bg-red-50 text-red-700",
        outline: "border border-red-200 bg-red-50 text-red-700",
        solid: "bg-red-600 text-white",
        ring: "ring-red-600/20",
        dot: "bg-red-500",
    },
    rose: {
        soft: "bg-rose-50 text-rose-700",
        outline: "border border-rose-200 bg-rose-50 text-rose-700",
        solid: "bg-rose-600 text-white",
        ring: "ring-rose-600/20",
        dot: "bg-rose-500",
    },
    orange: {
        soft: "bg-orange-50 text-orange-700",
        outline: "border border-orange-200 bg-orange-50 text-orange-700",
        solid: "bg-orange-600 text-white",
        ring: "ring-orange-600/20",
        dot: "bg-orange-500",
    },
    purple: {
        soft: "bg-purple-50 text-purple-700",
        outline: "border border-purple-200 bg-purple-50 text-purple-700",
        solid: "bg-purple-600 text-white",
        ring: "ring-purple-600/20",
        dot: "bg-purple-500",
    },
    indigo: {
        soft: "bg-indigo-50 text-indigo-700",
        outline: "border border-indigo-200 bg-indigo-50 text-indigo-700",
        solid: "bg-indigo-600 text-white",
        ring: "ring-indigo-600/20",
        dot: "bg-indigo-500",
    },
    cyan: {
        soft: "bg-cyan-50 text-cyan-700",
        outline: "border border-cyan-200 bg-cyan-50 text-cyan-700",
        solid: "bg-cyan-600 text-white",
        ring: "ring-cyan-600/20",
        dot: "bg-cyan-500",
    },
    sky: {
        soft: "bg-sky-50 text-sky-700",
        outline: "border border-sky-200 bg-sky-50 text-sky-700",
        solid: "bg-sky-600 text-white",
        ring: "ring-sky-600/20",
        dot: "bg-sky-500",
    },
};

const SIZES = {
    xs: "gap-1 px-2 py-0.5 text-[11px]",
    sm: "gap-1 px-2.5 py-0.5 text-xs",
    md: "gap-1.5 px-2.5 py-1 text-xs",
    lg: "gap-1.5 px-3 py-1 text-sm",
};

/**
 * @param {Object} props
 * @param {React.ReactNode} props.children - Nội dung nhãn.
 * @param {keyof TONES} [props.tone="neutral"] - Bảng màu.
 * @param {"soft"|"outline"|"solid"} [props.variant="soft"] - Kiểu nền.
 * @param {"xs"|"sm"|"md"|"lg"} [props.size="sm"]
 * @param {React.ComponentType} [props.icon] - Icon lucide đặt trước nhãn.
 * @param {number} [props.iconSize] - Kích thước icon (mặc định theo size).
 * @param {boolean} [props.dot=false] - Hiển thị chấm màu thay cho icon.
 * @param {string} [props.dotClassName] - Ghi đè class của chấm màu (vd: animate-pulse).
 * @param {boolean} [props.ring=false] - Thêm viền ring mảnh.
 * @param {"full"|"md"} [props.rounded="full"]
 * @param {string} [props.className]
 */
function Badge({
    children,
    tone = "neutral",
    variant = "soft",
    size = "sm",
    icon: Icon,
    iconSize,
    dot = false,
    dotClassName,
    ring = false,
    rounded = "full",
    className = "",
    ...props
}) {
    const palette = TONES[tone] || TONES.neutral;
    const resolvedIconSize =
        iconSize ?? (size === "xs" ? 12 : size === "lg" ? 16 : 14);

    return (
        <span
            className={[
                "inline-flex items-center whitespace-nowrap font-medium",
                rounded === "full" ? "rounded-full" : "rounded-md",
                SIZES[size] || SIZES.sm,
                palette[variant] || palette.soft,
                ring ? `ring-1 ring-inset ${palette.ring}` : "",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
            {...props}
        >
            {dot && (
                <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClassName || palette.dot}`}
                    aria-hidden="true"
                />
            )}
            {Icon && (
                <Icon
                    size={resolvedIconSize}
                    strokeWidth={2}
                    className="shrink-0"
                    aria-hidden="true"
                />
            )}
            {children}
        </span>
    );
}

/**
 * StatusBadge - render nhanh nhãn theo bảng meta của từng module.
 * @param {Object} props
 * @param {string} props.status - Giá trị trạng thái cần tra cứu.
 * @param {Object} [props.meta] - Bảng ánh xạ trạng thái.
 * @param {string} [props.fallbackLabel] - Nhãn khi không tìm thấy.
 * @param {keyof TONES} [props.fallbackTone="neutral"]
 */
function StatusBadge({
    status,
    meta = {},
    fallbackLabel,
    fallbackTone = "neutral",
    ...props
}) {
    const entry = meta?.[status];
    const config = typeof entry === "string" ? { tone: entry } : entry || {};

    return (
        <Badge tone={config.tone || fallbackTone} icon={config.icon} {...props}>
            {config.label || fallbackLabel || status || "Không xác định"}
        </Badge>
    );
}

export { Badge, StatusBadge, TONES as BADGE_TONES };
export default Badge;
