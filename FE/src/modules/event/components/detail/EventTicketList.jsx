import { Ticket } from "lucide-react";
import { formatVND } from "../../../../utils/formatCurrency";
import { Alert } from "../../../../components/common/Arlet";

export default function EventTicketList({ ticketTypes: allTicketTypes = [], quantities = {}, onQuantityChange, maxTickets = 10, disabled = false, onBuy, buying = false, error = "", manualSeats = false, readOnly = false, now }) {
    // Khu vực sân khấu không bán vé nên không hiển thị giá.
    const ticketTypes = (allTicketTypes || []).filter(
        (ticket) => ticket.zone?.type !== "STAGE"
    );

    if (ticketTypes.length === 0) {
        return (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
                <Ticket className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-900">Chưa có loại vé mở bán</h3>
                <p className="mt-1 text-xs text-slate-500">
                    Ban tổ chức hiện chưa công bố danh sách vé cho sự kiện này. Vui lòng quay lại sau!
                </p>
            </div>
        );
    }

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Ticket className="h-4.5 w-4.5 text-blue-600" />
                Thông tin hạng vé
            </h2>

            <div className="mt-3 divide-y divide-slate-100">
                {ticketTypes.map((ticket) => {
                    const isSoldOut = ticket.isSoldOut;
                    const unavailable = isSoldOut || ticket.status !== "ACTIVE" ||
                        (ticket.saleStartAt && new Date(ticket.saleStartAt).getTime() > now) ||
                        (ticket.saleEndAt && new Date(ticket.saleEndAt).getTime() <= now);
                    const otherQuantity = Object.entries(quantities).reduce((sum, [id, quantity]) => sum + (id === ticket.id ? 0 : quantity), 0);
                    const limit = Math.max(0, Math.min(maxTickets - otherQuantity, ticket.remainingQuantity));
                    const priceFormatted = Number(ticket.price) === 0
                        ? "Miễn phí"
                        : formatVND(ticket.price);

                    return (
                        <div
                            key={ticket.id}
                            className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-semibold text-slate-900">{ticket.name}</h3>
                                {unavailable ? (
                                    <span className="rounded bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                                        {isSoldOut ? "Hết vé" : "Không mở bán"}
                                    </span>
                                ) : (
                                    <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                        Còn vé
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center gap-4 sm:gap-5">
                                <span className="text-sm font-bold text-blue-600">
                                    {priceFormatted}
                                </span>
                                {!readOnly && (manualSeats && ticket.zone?.type === "SEATED" ? (
                                    <span className="text-sm text-slate-600">Đã chọn {quantities[ticket.id] || 0} ghế</span>
                                ) : <label className="flex items-center gap-2 text-sm text-slate-600">
                                    Số lượng
                                    <select
                                        aria-label={`Số lượng ${ticket.name}`}
                                        value={quantities[ticket.id] || 0}
                                        disabled={disabled || unavailable || buying}
                                        onChange={(e) => onQuantityChange(ticket.id, Number(e.target.value))}
                                        className="rounded-lg border border-slate-300 px-2 py-1"
                                    >
                                        {Array.from({ length: limit + 1 }, (_, count) => (
                                            <option key={count} value={count}>{count}</option>
                                        ))}
                                    </select>
                                </label>)}
                            </div>
                        </div>
                    );
                })}
            </div>
            {!readOnly && <><p className="mt-3 text-sm text-slate-500">Tối đa {maxTickets} vé mỗi đơn. Vé được giữ trong 15 phút.</p>
            {error && <Alert variant="error">{error}</Alert>}
            <button type="button" disabled={disabled || buying || !Object.values(quantities).some(Boolean)} onClick={onBuy}
                className="mt-4 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">
                {buying ? "Đang giữ vé..." : "Tiếp tục đặt vé"}
            </button></>}
        </div>
    );
}
