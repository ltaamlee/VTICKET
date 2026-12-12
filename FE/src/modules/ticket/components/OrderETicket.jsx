function formatDateTime(value) {
    if (!value) return "Chưa cập nhật";
    return new Date(value).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}

function qrSrc(token) {
    return `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(token)}`;
}

function Notch() {
    return (
        <>
            <span className="absolute -left-[11px] top-[calc(100%-132px)] h-[22px] w-[22px] rounded-full bg-slate-50" />
            <span className="absolute -right-[11px] top-[calc(100%-132px)] h-[22px] w-[22px] rounded-full bg-slate-50" />
        </>
    );
}

function Row({ label, value, mono = false }) {
    return (
        <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                {label}
            </p>
            <p
                className={`mt-1 truncate text-sm font-bold text-slate-900 ${
                    mono ? "font-mono" : ""
                }`}
            >
                {value || "—"}
            </p>
        </div>
    );
}

/**
 * Thẻ vé điện tử (e-ticket) kiểu "thank you ticket": đầu thẻ là lời cảm ơn,
 * thân vé là thông tin, cuống dưới có khấc hai bên và mã QR.
 */
export default function OrderETicket({
    buyerName,
    eventName,
    sessionAt,
    ticketTypeName,
    zoneName,
    seatLabel,
    orderCode,
    ticketCode,
    qrToken,
    index = 0,
}) {
    const confirmation = orderCode || ticketCode || "";
    const seatText = [zoneName, seatLabel ? `Ghế ${seatLabel}` : ""]
        .filter(Boolean)
        .join(" · ");

    return (
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_6px_24px_rgba(15,23,42,0.08)]">
            {/* Đầu vé */}
            <div className="px-6 pb-5 pt-7 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-2xl">
                    🎉
                </div>
                <h3 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900">
                    Thank you!
                </h3>
                <p className="mx-auto mt-1 max-w-xs text-sm leading-relaxed text-slate-500">
                    {index === 0
                        ? "Vé của bạn đã được phát hành thành công."
                        : "Vé điện tử của bạn đã sẵn sàng."}
                </p>
                {eventName && (
                    <p className="mt-2 line-clamp-2 text-sm font-semibold text-blue-600">
                        {eventName}
                    </p>
                )}
            </div>

            {/* Đường đứt */}
            <div
                className="mx-5 h-px"
                style={{
                    backgroundImage:
                        "repeating-linear-gradient(to right, #CBD5E1 0 6px, transparent 6px 12px)",
                }}
            />

            {/* Thân vé */}
            <div className="space-y-4 px-6 py-5">
                <div className="grid grid-cols-2 gap-4">
                    <Row label="Ticket ID" value={ticketCode || confirmation} mono />
                    <div className="text-right">
                        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                            Hạng vé
                        </p>
                        <p className="mt-1 truncate text-sm font-bold text-slate-900">
                            {ticketTypeName || "Vé"}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <Row label="Date & Time" value={formatDateTime(sessionAt)} />
                    <div className="text-right">
                        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                            Khu vực / Ghế
                        </p>
                        <p className="mt-1 truncate text-sm font-bold text-slate-900">
                            {seatText || "Khu vực chung"}
                        </p>
                    </div>
                </div>

                {/* Người sở hữu vé */}
                <div className="flex items-center gap-3 rounded-2xl bg-slate-100/80 px-4 py-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-amber-400 text-sm font-bold text-white">
                        {(buyerName || "K").charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                            {buyerName || "Khách hàng VTicket"}
                        </p>
                        <p className="truncate font-mono text-[11px] text-slate-500">
                            {orderCode ? `Đơn ${orderCode}` : "Vé điện tử"}
                        </p>
                    </div>
                </div>
            </div>

            {/* Cuống vé: khấc hai bên + QR */}
            <div className="relative">
                <Notch />
                <div
                    className="mx-5 h-px"
                    style={{
                        backgroundImage:
                            "repeating-linear-gradient(to right, #E2E8F0 0 6px, transparent 6px 12px)",
                    }}
                />

                <div className="flex flex-col items-center gap-3 px-6 pb-8 pt-6">
                    {qrToken ? (
                        <img
                            src={qrSrc(qrToken)}
                            alt={`Mã QR vé ${ticketCode || ""}`}
                            className="h-36 w-36 rounded-lg object-contain"
                        />
                    ) : (
                        <div className="flex h-36 w-36 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">
                            Chưa có mã QR
                        </div>
                    )}
                    <p className="font-mono text-xs tracking-[0.2em] text-slate-600">
                        {ticketCode || confirmation || "VTICKET"}
                    </p>
                    <p className="text-[11px] text-slate-400">
                        Xuất trình mã này tại cổng check-in
                    </p>
                </div>
            </div>
        </div>
    );
}
