import { Link } from "react-router-dom";
import {
    ArrowUpFromLine,
    CalendarPlus,
    CircleAlert,
    CreditCard,
    Info,
    Ticket,
    UserPlus,
    Wallet,
} from "lucide-react";

const ACTIVITY_META = {
    USER_REGISTERED: { icon: UserPlus, tone: "bg-blue-50 text-blue-600" },
    EVENT_CREATED: { icon: CalendarPlus, tone: "bg-violet-50 text-violet-600" },
    WALLET_TOPUP: { icon: Wallet, tone: "bg-emerald-50 text-emerald-600" },
    WITHDRAW_REQUEST: { icon: ArrowUpFromLine, tone: "bg-amber-50 text-amber-600" },
    ORDER_PAID: { icon: Ticket, tone: "bg-cyan-50 text-cyan-600" },
    RESALE_PAID: { icon: CreditCard, tone: "bg-indigo-50 text-indigo-600" },
};

const ALERT_META = {
    critical: { icon: CircleAlert, className: "border-rose-200 bg-rose-50 text-rose-700", dot: "bg-rose-500" },
    warning: { icon: CircleAlert, className: "border-amber-200 bg-amber-50 text-amber-700", dot: "bg-amber-500" },
    info: { icon: Info, className: "border-blue-200 bg-blue-50 text-blue-700", dot: "bg-blue-500" },
};

const currency = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
});

const timeAgo = (() => {
    const rtf = new Intl.RelativeTimeFormat("vi", { numeric: "auto" });
    const UNITS = [
        ["year", 31536000],
        ["month", 2592000],
        ["day", 86400],
        ["hour", 3600],
        ["minute", 60],
    ];
    return (date) => {
        const seconds = Math.round((new Date(date).getTime() - Date.now()) / 1000);
        if (Math.abs(seconds) < 60) return rtf.format(seconds, "second");
        for (const [unit, size] of UNITS) {
            if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
        }
        return rtf.format(seconds, "second");
    };
})();

const absoluteDate = new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
});

/** Dòng hoạt động gần đây. */
export function ActivityItem({ activity }) {
    const meta = ACTIVITY_META[activity.kind] || { icon: Info, tone: "bg-slate-100 text-slate-600" };
    const Icon = meta.icon;

    const body = (
        <div className="flex min-w-0 items-start gap-3">
            <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${meta.tone}`}>
                <Icon size={15} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-slate-800">{activity.title}</p>
                <p className="truncate text-xs text-slate-500" title={activity.description}>
                    {activity.description || "—"}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400" title={absoluteDate.format(new Date(activity.at))}>
                    {timeAgo(activity.at)}
                </p>
            </div>
            {activity.amount != null && (
                <span className="shrink-0 text-xs font-semibold text-slate-700">
                    {currency.format(activity.amount)}
                </span>
            )}
        </div>
    );

    return (
        <li className="min-w-0 rounded-xl px-2 py-2 transition hover:bg-slate-50">
            {activity.link ? (
                <Link to={activity.link} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                    {body}
                </Link>
            ) : (
                body
            )}
        </li>
    );
}

/** Thẻ cảnh báo hệ thống theo mức độ. */
export function AlertItem({ alert }) {
    const meta = ALERT_META[alert.level] || ALERT_META.info;
    const Icon = meta.icon;

    return (
        <li>
            <Link
                to={alert.link || "#"}
                className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 transition hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${meta.className}`}
            >
                <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold">{alert.title}</p>
                    <p className="mt-0.5 text-xs opacity-90">{alert.description}</p>
                </div>
                <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${meta.dot}`} aria-hidden="true" />
            </Link>
        </li>
    );
}
