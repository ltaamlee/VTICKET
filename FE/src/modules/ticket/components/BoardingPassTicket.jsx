const INK = "#111113";
const LABEL = "#3A3A3C";
const MUTED = "#9A9AA0";
const HAIRLINE = "#E8E8EC";

function formatDate(value) {
    if (!value) return "Chưa cập nhật";
    return new Date(value).toLocaleDateString("vi-VN", {
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}

function formatTime(value) {
    if (!value) return "--:--";
    return new Date(value).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
    });
}

function Barcode({ seed = "" }) {
    // Sinh dãy vạch ổn định từ mã vé.
    const source = String(seed) || "VTICKET";
    let base = 7;
    for (let i = 0; i < source.length; i += 1) {
        base = (base * 31 + source.charCodeAt(i)) % 1000003;
    }
    const bars = [];
    let state = base;
    for (let index = 0; index < 64; index += 1) {
        state = (state * 1103515245 + 12345 + index) % 2147483648;
        bars.push({ width: 1 + (state % 3), filled: index % 2 === 0 });
    }
    return (
        <div className="flex h-full items-end gap-[2px]">
            {bars.map((bar, index) => (
                <span
                    key={index}
                    style={{
                        width: bar.width,
                        background: bar.filled ? INK : "transparent",
                        height: bar.filled ? "100%" : "0",
                    }}
                />
            ))}
        </div>
    );
}

/**
 * Vé điện tử kiểu boarding pass: khấc hai bên, đường đứt cuống vé, barcode.
 */
export default function BoardingPassTicket({
    eventName,
    sessionAt,
    ticketTypeName,
    zoneName,
    seatLabel,
    buyerName,
    ticketCode,
    orderCode,
}) {
    return (
        <div
            className="relative bg-white shadow-[0_4px_14px_rgba(0,0,0,0.22)]"
            style={{ borderRadius: "6px 6px 18px 18px" }}
        >
            {/* Khấc hai bên */}
            <span className="absolute -left-[13px] top-[calc(100%-128px)] h-[26px] w-[26px] rounded-full" style={{ background: "#F8FAFC" }} />
            <span className="absolute -right-[13px] top-[calc(100%-128px)] h-[26px] w-[26px] rounded-full" style={{ background: "#F8FAFC" }} />

            <div className="px-[22px] pt-5">
                <div className="flex items-end justify-between gap-4">
                    <div className="min-w-0">
                        <p className="text-[11px] font-medium uppercase tracking-wider" style={{ color: LABEL }}>
                            Sự kiện
                        </p>
                        <p className="mt-1.5 truncate text-[23px] font-bold leading-none tracking-tight" style={{ color: INK }}>
                            {eventName || "VTICKET"}
                        </p>
                    </div>
                    <div className="shrink-0 text-right">
                        <p className="text-[11px] font-medium uppercase tracking-wider" style={{ color: LABEL }}>
                            Giờ diễn
                        </p>
                        <p className="mt-1.5 text-[23px] font-bold leading-none tracking-tight" style={{ color: INK }}>
                            {formatTime(sessionAt)}
                        </p>
                    </div>
                </div>

                <div className="my-[18px] h-px" style={{ background: HAIRLINE }} />

                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className="text-xs" style={{ color: LABEL }}>Ngày</p>
                        <p className="mt-1.5 text-2xl font-extrabold leading-none tracking-tight" style={{ color: INK }}>
                            {formatDate(sessionAt)}
                        </p>
                        <p className="mt-1.5 text-[11px]" style={{ color: MUTED }}>
                            {buyerName || "Khách mời"}
                        </p>
                    </div>

                    <div className="mt-7 flex flex-1 items-center gap-1 px-2">
                        <span className="h-px flex-1 border-t border-dashed" style={{ borderColor: "#C9C9CF" }} />
                        <svg viewBox="0 0 24 24" className="h-4 w-4 rotate-90 fill-[#3A3A3C]">
                            <path d="M12 2c.6 0 1 .6 1 1.4v6.1l9 4.7v2l-9-2.8v5.6l3 2v1.3l-4-1-4 1V21l3-2v-5.6l-9 2.8v-2l9-4.7V3.4C11 2.6 11.4 2 12 2Z" />
                        </svg>
                        <span className="h-px flex-1 border-t border-dashed" style={{ borderColor: "#C9C9CF" }} />
                    </div>

                    <div className="min-w-0 text-right">
                        <p className="text-xs" style={{ color: LABEL }}>Ghế / Khu vực</p>
                        <p className="mt-1.5 text-2xl font-extrabold leading-none tracking-tight" style={{ color: INK }}>
                            {seatLabel || "GA"}
                        </p>
                        <p className="mt-1.5 text-[11px]" style={{ color: MUTED }}>
                            {zoneName || "Khu vực chung"}
                        </p>
                    </div>
                </div>

                <div className="mt-6 grid grid-cols-12 gap-3">
                    <div className="col-span-5 min-w-0">
                        <p className="text-xs" style={{ color: MUTED }}>Hạng vé</p>
                        <p className="mt-1.5 truncate text-[13.5px] font-bold" style={{ color: INK }}>
                            {ticketTypeName || "Vé"}
                        </p>
                    </div>
                    <div className="col-span-3 min-w-0">
                        <p className="text-xs" style={{ color: MUTED }}>Mã vé</p>
                        <p className="mt-1.5 truncate text-[13.5px] font-bold" style={{ color: INK }}>
                            {ticketCode || "—"}
                        </p>
                    </div>
                    <div className="col-span-4 min-w-0 text-right">
                        <p className="text-xs" style={{ color: MUTED }}>Mã đơn</p>
                        <p className="mt-1.5 truncate text-[13.5px] font-bold" style={{ color: INK }}>
                            {orderCode || "—"}
                        </p>
                    </div>
                </div>

                <div className="h-6" />
            </div>

            {/* Cuống vé */}
            <div className="relative">
                <div
                    className="absolute inset-x-0 top-0 h-px"
                    style={{
                        backgroundImage: "repeating-linear-gradient(to right, #D6D6DB 0 5px, transparent 5px 10px)",
                        margin: "0 21px",
                    }}
                />
                <div className="flex h-32 flex-col items-center pt-6">
                    <p className="text-xs font-semibold uppercase tracking-[1.6px]" style={{ color: INK }}>
                        Vé điện tử
                    </p>
                    <div className="mt-3.5 h-16 w-full px-6">
                        <Barcode seed={ticketCode || orderCode} />
                    </div>
                </div>
            </div>
        </div>
    );
}
