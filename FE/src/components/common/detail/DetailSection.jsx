import { formatVND } from "../../../utils/formatCurrency";

export function DetailSection({
    icon: Icon,
    title,
    caption,
    children,
    className = "",
    headerClassName = "",
    bodyClassName = "",
    variant = "card",
}) {
    if (variant === "plain") {
        return (
            <section className={`mt-6 ${className}`}>
                <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-900">
                    {Icon && <Icon className="h-4 w-4 text-blue-600" />}
                    {title}
                    {caption && (
                        <span className="text-[11px] font-normal normal-case text-slate-400">{caption}</span>
                    )}
                </h2>
                <div className={`mt-3 space-y-3 border-y border-slate-200 py-4 ${bodyClassName}`}>
                    {children}
                </div>
            </section>
        );
    }

    return (
        <section className={`overflow-hidden rounded-xl border border-gray-200 bg-white ${className}`}>
            <div className={`flex items-center gap-2 border-b border-gray-100 px-4 py-3 ${headerClassName}`}>
                {Icon && <Icon className="h-4 w-4 shrink-0 text-blue-600" />}
                <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
                {caption && <span className="truncate text-[11px] font-medium text-gray-400">{caption}</span>}
            </div>
            <div className={`px-4 py-4 ${bodyClassName}`}>{children}</div>
        </section>
    );
}

export function DetailField({ label, children, mono = false, className = "", fallback = "—" }) {
    return (
        <div className={`min-w-0 ${className}`}>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-gray-400">{label}</dt>
            <dd className={`mt-0.5 min-w-0 break-words text-sm text-gray-900 ${mono ? "font-mono" : ""}`}>
                {children || fallback}
            </dd>
        </div>
    );
}

export function InfoLine({ label, value, mono = false, className = "" }) {
    return (
        <div className={`flex items-start justify-between gap-4 text-sm ${className}`}>
            <span className="shrink-0 text-slate-500">{label}</span>
            <span
                className={`min-w-0 wrap-break-word text-right font-medium text-slate-900 ${
                    mono ? "font-mono" : ""
                }`}
            >
                {value || "—"}
            </span>
        </div>
    );
}

const DEFAULT_DOT_CLASSES = {
    CREATED: "bg-blue-500 ring-blue-200",
    ORDER_CREATED: "bg-amber-500 ring-amber-200",
    PAID: "bg-emerald-500 ring-emerald-200",
    CANCELLED: "bg-rose-500 ring-rose-200",
    EXPIRED: "bg-slate-400 ring-slate-200",
    WALLET: "bg-indigo-500 ring-indigo-200",
    NOTIFICATION: "bg-slate-400 ring-slate-200",
};

export function Timeline({
    items = [],
    dotClasses = DEFAULT_DOT_CLASSES,
    emptyText = "Chưa có mốc xử lý nào.",
}) {
    if (!items.length) {
        return <p className="py-6 text-center text-sm text-slate-400">{emptyText}</p>;
    }

    return (
        <ol className="relative space-y-4 border-l border-slate-200 pl-5">
            {items.map((item) => (
                <li key={item.id} className="relative">
                    <span
                        className={`absolute -left-[26px] top-1 h-3 w-3 rounded-full border-2 border-white ring-1 ${
                            dotClasses[item.type] || "bg-slate-400 ring-slate-200"
                        }`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-slate-900">{item.title}</p>
                        {item.at && (
                            <span className="text-xs text-slate-400">
                                {new Date(item.at).toLocaleString("vi-VN")}
                            </span>
                        )}
                    </div>
                    {item.detail && <p className="mt-0.5 text-xs text-slate-500">{item.detail}</p>}
                    {item.amount != null && (
                        <p className="mt-0.5 text-xs font-semibold text-indigo-600">
                            {formatVND(item.amount)}
                        </p>
                    )}
                </li>
            ))}
        </ol>
    );
}