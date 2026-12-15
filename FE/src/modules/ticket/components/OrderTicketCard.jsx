function formatDateTime(value) {
    if (!value) return "";
    return new Date(value).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}

/**
 * Một hạng vé trong đơn: thông tin loại vé + danh sách mã vé / ghế.
 */
export default function OrderTicketCard({ item }) {
    const event = item.ticketType?.event;
    const session = item.ticketType?.session;
    const tickets = item.tickets || [];

    return (
        <article className="py-5 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <h3 className="text-base font-semibold text-slate-900">
                        {event?.name || "Sự kiện"}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                        {item.ticketType?.name} · Số lượng {item.quantity}
                    </p>
                    {session?.startAt && (
                        <p className="mt-1 text-xs text-slate-500">
                            Suất diễn: {formatDateTime(session.startAt)}
                        </p>
                    )}
                </div>
                <p className="text-base font-semibold text-slate-900">
                    {Number(item.subtotal || 0).toLocaleString("vi-VN")} đ
                </p>
            </div>

            {tickets.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                    {tickets.map((ticket) => (
                        <li
                            key={ticket.ticketCode}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                        >
                            <span className="font-mono font-semibold text-slate-800">
                                {ticket.ticketCode}
                            </span>
                            {ticket.seat && (
                                <span className="text-slate-500">
                                    Ghế {ticket.seat.rowLabel}
                                    {ticket.seat.seatNumber}
                                </span>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </article>
    );
}
