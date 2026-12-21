import { useEffect, useState } from "react";

export default function useCountdown(expiresAt, now) {
    const [localNow, setLocalNow] = useState(() => Date.now());

    useEffect(() => {
        if (!expiresAt || now != null) return undefined;
        const timer = setInterval(() => setLocalNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, [expiresAt, now]);

    if (!expiresAt) {
        return { remainingSeconds: 0, minutes: 0, seconds: "00", expired: true };
    }

    const current = now != null ? Number(now) : localNow;
    const remainingSeconds = Math.max(
        0,
        Math.ceil((new Date(expiresAt).getTime() - current) / 1000)
    );
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = String(remainingSeconds % 60).padStart(2, "0");

    return {
        remainingSeconds,
        minutes,
        seconds,
        expired: remainingSeconds === 0,
    };
}