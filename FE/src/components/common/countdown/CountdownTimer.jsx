import { Clock } from "lucide-react";

import useCountdown from "./useCountdown";

export default function CountdownTimer({
    expiresAt,
    now,
    variant = "badge",
    className = "",
    children,
}) {
    const countdown = useCountdown(expiresAt, now);
    if (!expiresAt || (now != null && Number.isNaN(Number(now)))) return null;

    const label = `${countdown.minutes}:${countdown.seconds}`;

    if (children) {
        return <>{children(countdown)}</>;
    }

    if (variant === "banner") {
        return (
            <div
                className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold ${
                    countdown.remainingSeconds < 120
                        ? "border-rose-200 bg-rose-50 text-rose-700"
                        : "border-amber-200 bg-amber-50 text-amber-700"
                } ${className}`}
            >
                <Clock className="h-4 w-4 shrink-0" />
                {label}
            </div>
        );
    }

    return (
        <div
            className={`fixed right-4 top-20 z-40 rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white shadow-lg ${className}`}
            aria-label={`Thời gian còn lại ${countdown.minutes} phút ${countdown.seconds} giây`}
        >
            Thời gian còn lại: {label}
        </div>
    );
}
