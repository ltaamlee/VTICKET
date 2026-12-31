import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Minus, Plus, RotateCcw } from "lucide-react";
import SeatMapPreview from "../../../organizer/seatmaps/components/SeatMapPreview";
import { formatVND as money } from "../../../../utils/formatCurrency";
import { formatSeatLabel } from "../../../../utils/seats/zoneIdentity";
import { getAvailableSeats } from "../../services/eventService";

function isAvailable(type, now) {
    return type.status === "ACTIVE" && !type.isSoldOut &&
        (!type.saleStartAt || new Date(type.saleStartAt).getTime() <= now) &&
        (!type.saleEndAt || new Date(type.saleEndAt).getTime() > now);
}

export default function EventBookingWorkspace({
    event, eventPath, sessions, selectedSession, onSelectSession, ticketTypes,
    quantities, selectedSeats, onQuantityChange, onSeatToggle, onRefreshSeats,
    onBuy, buying, error, disabled, maxTickets, now, pendingOrderId, orderStatus, expired, onRestart,
}) {
    const hasSeatMap = Boolean(event?.seatMap);
    const manual = hasSeatMap && event.seatSelectionMode === "MANUAL";
    const [activeTypeId, setActiveTypeId] = useState("");
    const [groups, setGroups] = useState([]);
    const [loadingSeats, setLoadingSeats] = useState(manual);
    const [seatError, setSeatError] = useState("");
    const [zoom, setZoom] = useState(100);
    const types = useMemo(
        () => ticketTypes.filter((type) => type.zone?.type !== "STAGE"),
        [ticketTypes]
    );

    useEffect(() => {
        if (!manual) return;
        let cancelled = false;
        getAvailableSeats(event.id, selectedSession?.id)
            .then((response) => {
                if (!cancelled) {
                    setGroups(response.data);
                    setLoadingSeats(false);
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setSeatError(err.message || "Không thể tải tình trạng ghế");
                    setLoadingSeats(false);
                }
            });
        return () => { cancelled = true; };
    }, [event.id, manual, selectedSession?.id]);

    const activeType = types.find((type) => type.id === activeTypeId);
    const totalCount = Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0);
    const total = types.reduce((sum, type) => sum + (quantities[type.id] || 0) * Number(type.price), 0);

    const zones = {};
    for (const zone of event.seatMap?.zones || []) {
        const zoneTypes = types.filter((type) => type.zoneId === zone.id);
        if (!zoneTypes.length || zone.type === "STAGE") continue;
        const availableTypes = zoneTypes.filter((type) => isAvailable(type, now));
        const preferred = availableTypes.find((type) => type.id === activeTypeId) || availableTypes[0];
        const group = groups.find((entry) => entry.ticketTypeId === preferred?.id);
        const seats = {};
        for (const seat of group?.seats || []) {
            const selectedType = zoneTypes.find((type) => (selectedSeats[type.id] || []).includes(seat.id));
            const type = selectedType || preferred;
            const selected = Boolean(selectedType);
            seats[`${seat.rowLabel}|${seat.seatNumber}`] = {
                id: seat.id, typeId: type?.id, label: formatSeatLabel(zone, seat.rowLabel, seat.seatNumber),
                available: seat.available, selected,
                canSelect: Boolean(type && (selected || (seat.available && isAvailable(type, now)))),
            };
        }
        zones[zone.id] = {
            enabled: availableTypes.length > 0,
            active: activeType?.zoneId === zone.id,
            seats,
        };
    }

    function selectZone(zoneId) {
        const candidates = types.filter((type) => type.zoneId === zoneId && isAvailable(type, now));
        const chosen = candidates.find((type) => type.id === activeTypeId) || candidates[0];
        if (chosen) setActiveTypeId(chosen.id);
    }

    const interaction = {
        mode: manual ? "MANUAL" : "AUTO", zones, disabled: disabled || buying,
        seatsDisabled: loadingSeats || Boolean(seatError),
        onZoneSelect: selectZone,
        onSeatToggle: (seat) => {
            setActiveTypeId(seat.typeId);
            onSeatToggle(seat.typeId, seat.id);
        },
    };

    return (
        <main className={`flex flex-1 flex-col bg-slate-100 text-slate-900 lg:flex-row ${hasSeatMap ? "" : "lg:justify-center"}`}>
            <section className={hasSeatMap ? "min-w-0 flex-1 p-3 sm:p-5" : "hidden"}>
                <div className="flex items-center justify-between gap-3">
                    <Link
                        to={eventPath}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                    >
                        ← Trở về
                    </Link>
                    <div className="min-w-0 text-right sm:text-center">
                        <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                            {hasSeatMap
                                ? (manual ? "Chọn ghế hoặc khu vực" : "Chọn khu vực")
                                : "Chọn hạng vé"}
                        </h1>
                        <p className="text-[11px] text-slate-500">
                            {hasSeatMap
                                ? (manual ? "Bấm vào ghế hoặc khu vực để chọn vé" : "Bấm vào khu vực để chọn vé")
                                : "Chọn hạng vé và số lượng phù hợp"}
                        </p>
                    </div>
                    <span className="hidden w-20 shrink-0 sm:block" />
                </div>

                {hasSeatMap && (
                    <>
                        {manual && (
                            <div className="mt-4 flex flex-wrap justify-center gap-2 text-[11px] font-medium">
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-slate-600">
                                    <span className="h-2.5 w-2.5 rounded-full border border-slate-300 bg-white" />
                                    Đang trống
                                </span>
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-indigo-700">
                                    <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
                                    Đang chọn
                                </span>
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-rose-600">
                                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                                    Không chọn được
                                </span>
                            </div>
                        )}

                        <div className="mt-4 flex items-center justify-center gap-2">
                            <div className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1 shadow-sm">
                                <button type="button" aria-label="Thu nhỏ sơ đồ" onClick={() => setZoom((value) => Math.max(100, value - 50))} className="rounded-full p-1.5 text-slate-600 transition hover:bg-slate-100"><Minus size={16} /></button>
                                <button type="button" aria-label="Đặt lại kích thước sơ đồ" onClick={() => setZoom(100)} className="rounded-full p-1.5 text-slate-600 transition hover:bg-slate-100"><RotateCcw size={16} /></button>
                                <button type="button" aria-label="Phóng to sơ đồ" onClick={() => setZoom((value) => Math.min(300, value + 50))} className="rounded-full p-1.5 text-slate-600 transition hover:bg-slate-100"><Plus size={16} /></button>
                            </div>
                            {manual && (
                                <button type="button" onClick={onRefreshSeats} disabled={buying} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 disabled:opacity-50">
                                    Cập nhật ghế
                                </button>
                            )}
                        </div>

                        <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                            {loadingSeats && <p className="py-3 text-center text-sm text-slate-500">Đang tải tình trạng ghế...</p>}
                            {seatError && <p role="alert" className="py-3 text-center text-sm text-rose-600">{seatError}. Hãy cập nhật ghế để thử lại.</p>}
                            <div className="overflow-auto">
                                <div style={{ width: `${zoom}%` }} className="mx-auto">
                                    <SeatMapPreview seatMap={event.seatMap} showCapacity={false}
                                        className="!border-0 !bg-transparent"
                                        bookingInteraction={interaction} />
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </section>

            <aside className={`flex w-full shrink-0 flex-col border-slate-200 bg-white lg:min-h-[calc(100vh-64px)] ${hasSeatMap ? "border-t lg:w-[380px] lg:border-l lg:border-t-0" : "mx-auto w-full max-w-xl border-x lg:shadow-sm"}`}>
                <div className="px-5 pt-5">
                    {!hasSeatMap && (
                        <Link
                            to={eventPath}
                            className="mb-4 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                        >
                            ← Trở về
                        </Link>
                    )}
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        Sự kiện
                    </p>
                    <h2 className="mt-1 line-clamp-2 text-base font-bold text-slate-900">
                        {event.name}
                    </h2>
                </div>

                <div className="mt-4 space-y-3 px-5 pb-5 text-sm">
                    {sessions.length > 0 ? (
                        <label className="block">
                            <span className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-900">
                                <CalendarDays size={16} /> Suất diễn
                            </span>
                            <select aria-label="Chọn suất diễn" value={selectedSession?.id || ""} disabled={buying}
                                onChange={(e) => onSelectSession(sessions.find((session) => session.id === e.target.value))}
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100">
                                {sessions.map((session) => <option key={session.id} value={session.id} disabled={session.ticketStatus !== "SELLING"}>{new Date(session.startAt).toLocaleString("vi-VN")} · {session.ticketStatus === "SELLING" ? "Đang bán" : "Không mở bán"}</option>)}
                            </select>
                        </label>
                    ) : (
                        <p className="flex items-center gap-2 text-sm text-slate-700">
                            <CalendarDays size={16} className="shrink-0 text-slate-400" /> {new Date(event.startAt).toLocaleString("vi-VN")}
                        </p>
                    )}
                </div>

                <div className="border-t border-dashed border-slate-200" />

                <div className="flex-1 px-5 py-5">
                    <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-900">
                        Giá vé
                    </h2>
                    {types.length === 0 && <p className="text-sm text-slate-500">Chưa có hạng vé.</p>}
                            <div className="space-y-2">
                        {types.map((type) => {
                            const available = isAvailable(type, now);
                            const quantity = quantities[type.id] || 0;
                            const color = type.zone?.color || "#4f46e5";
                            const selectSeats = manual && type.zone?.type === "SEATED";
                            const selectedForType = selectedSeats[type.id] || [];
                            const nextSeat = selectSeats && groups.find((group) => group.ticketTypeId === type.id)?.seats?.find(
                                (seat) => seat.available && !Object.values(selectedSeats).some((seats) => seats.includes(seat.id))
                            );
                            return (
                                <div key={type.id} className={`rounded-xl border p-3 text-xs transition ${activeTypeId === type.id ? "border-indigo-400 bg-indigo-50/70 ring-1 ring-indigo-300" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                                    <button type="button" disabled={disabled || buying || !available}
                                        onClick={() => setActiveTypeId(type.id)}
                                        className="flex w-full items-center gap-2 text-left disabled:opacity-50">
                                        <span className="h-5 w-8 shrink-0 rounded-md" style={{ backgroundColor: color }} />
                                        <span className="min-w-0 flex-1 font-semibold text-slate-800">{type.name}{!available ? " · Không mở bán" : ""}</span>
                                        <span className="shrink-0 font-semibold text-slate-900">{money(type.price)}</span>
                                    </button>
                                    <div className="mt-3 flex justify-end">
                                        <div className="flex items-center gap-2">
                                            <button type="button" aria-label={`Giảm số lượng ${type.name}`}
                                                disabled={disabled || buying || !available || quantity === 0}
                                                onClick={() => {
                                                    setActiveTypeId(type.id);
                                                    if (selectSeats) onSeatToggle(type.id, selectedForType[selectedForType.length - 1]);
                                                    else onQuantityChange(type.id, quantity - 1);
                                                }}
                                                className="rounded-lg border border-slate-300 p-1 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"><Minus size={16} /></button>
                                            <span aria-label={`Số lượng ${type.name}`} className="min-w-6 text-center font-semibold">{quantity}</span>
                                            <button type="button" aria-label={`Tăng số lượng ${type.name}`}
                                                disabled={disabled || buying || !available || (selectSeats && (loadingSeats || Boolean(seatError) || !nextSeat)) || (quantity >= type.remainingQuantity && totalCount < maxTickets)}
                                                onClick={() => {
                                                    setActiveTypeId(type.id);
                                                    if (selectSeats) onSeatToggle(type.id, nextSeat.id);
                                                    else onQuantityChange(type.id, quantity + 1);
                                                }}
                                                className="rounded-lg bg-indigo-600 p-1 text-white transition hover:bg-indigo-700 disabled:opacity-40"><Plus size={16} /></button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <div className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm">
                        {types.filter((type) => quantities[type.id] > 0).map((type) => {
                            const group = groups.find((entry) => entry.ticketTypeId === type.id);
                            const labels = (group?.seats || []).filter((seat) => (selectedSeats[type.id] || []).includes(seat.id)).map((seat) => formatSeatLabel({ code: group?.zoneCode || type.zone?.code, name: type.zone?.name }, seat.rowLabel, seat.seatNumber));
                            return <div key={type.id}>
                                <div className="flex justify-between gap-2 text-slate-700"><span>{type.name} × {quantities[type.id]}</span><span className="font-semibold">{money(Number(type.price) * quantities[type.id])}</span></div>
                                {labels.length > 0 && <p className="mt-1 text-xs text-slate-500">Ghế: {labels.join(", ")}</p>}
                            </div>;
                        })}
                        {totalCount > 0 && <div className="flex justify-between border-t border-slate-200 pt-3 font-bold text-slate-900"><span>Tổng cộng</span><span>{money(total)}</span></div>}
                    </div>
                    {pendingOrderId && !expired && <p className="mt-3 text-sm text-amber-600">{orderStatus === "PAID" ? "Đơn hàng đã hoàn tất." : "Bạn đã có đơn đang giữ vé. Tiếp tục thanh toán đơn này trước khi chọn lại."}</p>}
                    {expired && <p role="alert" className="mt-3 text-sm text-amber-600">Lượt mua vé đã hết thời gian. Hãy bắt đầu lại.</p>}
                    {error && <p role="alert" className="mt-3 text-sm text-rose-600">{error}</p>}
                </div>

                <div className="border-t border-slate-200 bg-white p-4">
                    {expired ? <button type="button" onClick={onRestart} className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800">Bắt đầu lại</button>
                        : pendingOrderId ? <><Link to={`/orders/${encodeURIComponent(pendingOrderId)}`} className="block w-full rounded-xl bg-slate-900 px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-slate-800">{orderStatus === "PAID" ? "Xem đơn hàng ›" : "Tiếp tục thanh toán ›"}</Link>
                            {orderStatus === "PAID" && <button type="button" onClick={onRestart} className="mt-3 w-full text-sm font-semibold text-indigo-600">Mua vé khác</button>}</>
                            : <button type="button" onClick={onBuy} disabled={disabled || buying || totalCount === 0}
                                className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400">
                                {buying ? "Đang giữ vé..." : totalCount ? `Tiếp tục đặt vé · ${money(total)}` : "Vui lòng chọn vé"}
                            </button>}
                </div>
            </aside>
        </main>
    );
}
