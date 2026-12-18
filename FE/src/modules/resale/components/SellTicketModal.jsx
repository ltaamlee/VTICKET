import { useEffect, useMemo, useState } from "react";
import {
    Ticket,
    Clock,
    MapPin,
    TrendingDown,
    TrendingUp,
    Repeat2,
    Check,
} from "lucide-react";

import FormPanel, {
    FORM_PANEL_INPUT_CLASS,
    FORM_PANEL_LABEL_CLASS,
} from "../../../components/common/form/FormPanel";
import CurrencyInput from "../../../components/common/form/CurrencyInput";
import { Alert } from "../../../components/common/Arlet";
import {
    createResaleListing,
    listMySellableTickets,
} from "../services/resaleService";
import { RESALE_MAX_PRICE, formatResalePrice } from "../constants/resaleConstants";

/**
 * SellTicketModal - Modal bán vé ngay trên sàn resale.
 *
 * Bước 1: chọn một vé còn đủ điều kiện đăng bán.
 * Bước 2: nhập giá bán lại (có gợi ý theo giá gốc) và đăng bán.
 */
export default function SellTicketModal({ onClose, onSuccess }) {
    const [tickets, setTickets] = useState([]);
    const [loadingTickets, setLoadingTickets] = useState(true);
    const [loadError, setLoadError] = useState("");

    const [selectedId, setSelectedId] = useState("");
    const [price, setPrice] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;

        listMySellableTickets({ page: 1 })
            .then((res) => {
                if (cancelled) return;
                const list = res.data?.tickets || [];
                setTickets(list);
                if (list.length > 0) setSelectedId(list[0].id);
            })
            .catch((err) => {
                if (!cancelled) {
                    setLoadError(
                        err.message || "Không thể tải danh sách vé có thể bán"
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoadingTickets(false);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const selectedTicket = tickets.find((t) => t.id === selectedId) || null;
    const originalPrice = Number(selectedTicket?.ticketType?.price || 0);

    // Giới hạn giá bán lại do BE tính theo giá gốc + chính sách sự kiện/hệ thống.
    const maxPrice = Number.isFinite(Number(selectedTicket?.maxResalePrice)) &&
        Number(selectedTicket?.maxResalePrice) > 0
        ? Number(selectedTicket.maxResalePrice)
        : RESALE_MAX_PRICE;

    const suggestions = useMemo(() => {
        if (!originalPrice) return [];
        return [
            { label: "70%", value: Math.round(originalPrice * 0.7) },
            { label: "85%", value: Math.round(originalPrice * 0.85) },
            { label: "100%", value: originalPrice },
        ];
    }, [originalPrice]);

    const isOverMax = price > maxPrice;
    const diffPercent = originalPrice
        ? Math.round(((price - originalPrice) / originalPrice) * 100)
        : 0;

    const handleSubmit = async (e) => {
        e?.preventDefault();

        if (!selectedTicket) {
            setError("Vui lòng chọn vé muốn bán lại.");
            return;
        }
        if (!price || price <= 0) {
            setError("Vui lòng nhập giá bán lại lớn hơn 0.");
            return;
        }
        if (isOverMax) {
            setError(
                `Giá bán không được vượt quá ${maxPrice.toLocaleString("vi-VN")} đ.`
            );
            return;
        }

        try {
            setSubmitting(true);
            setError("");

            await createResaleListing({ ticketId: selectedTicket.id, price });

            onSuccess?.("Đăng bán vé thành công! Vé của bạn đã lên sàn.");
        } catch (err) {
            setError(err.message || "Không thể đăng bán vé. Vui lòng thử lại.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <FormPanel
            icon={Repeat2}
            title="Bán vé của bạn"
            subtitle="Chọn vé muốn bán lại và đặt giá bán"
            onClose={onClose}
            onSubmit={handleSubmit}
            loading={submitting}
            error={error}
            submitText="Đăng bán vé"
        >
            {loadError && <Alert variant="error">{loadError}</Alert>}

            {/* Bước 1: chọn vé */}
            <div>
                <label className={FORM_PANEL_LABEL_CLASS}>
                    1. Chọn vé muốn bán
                </label>

                {loadingTickets ? (
                    <div className="space-y-2">
                        {[0, 1, 2].map((index) => (
                            <div
                                key={index}
                                className="h-20 animate-pulse rounded-xl border border-gray-200 bg-gray-50"
                            />
                        ))}
                    </div>
                ) : tickets.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center">
                        <Ticket className="mx-auto h-8 w-8 text-gray-300" />
                        <p className="mt-2 text-sm font-semibold text-gray-700">
                            Không có vé nào để bán lại
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            Chỉ vé đã mua, chưa check-in và sự kiện còn trong thời
                            hạn cho phép bán lại mới đăng bán được.
                        </p>
                    </div>
                ) : (
                    <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                        {tickets.map((ticket) => {
                            const event = ticket.event || {};
                            const ticketType = ticket.ticketType || {};
                            const seat = ticket.seat;
                            const active = ticket.id === selectedId;

                            return (
                                <button
                                    key={ticket.id}
                                    type="button"
                                    disabled={submitting}
                                    onClick={() => {
                                        setSelectedId(ticket.id);
                                        setPrice(0);
                                    }}
                                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                                        active
                                            ? "border-blue-500 bg-blue-50/70 ring-1 ring-blue-500"
                                            : "border-gray-200 bg-white hover:border-blue-300"
                                    }`}
                                >
                                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                                        {event.thumbnailUrl ? (
                                            <img
                                                src={event.thumbnailUrl}
                                                alt={event.name || "Sự kiện"}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center text-gray-300">
                                                <Ticket className="h-6 w-6" />
                                            </div>
                                        )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-bold text-gray-900">
                                            {event.name || "Sự kiện"}
                                        </p>
                                        <p className="truncate text-xs font-semibold text-gray-600">
                                            {ticketType.name || "Vé điện tử"}
                                            {seat
                                                ? ` · Ghế ${seat.rowLabel}${seat.seatNumber}`
                                                : ""}
                                        </p>
                                        {ticketType.session?.startAt && (
                                            <p className="truncate text-[11px] text-gray-500">
                                                {new Date(
                                                    ticketType.session.startAt
                                                ).toLocaleString("vi-VN")}
                                            </p>
                                        )}
                                    </div>

                                    <span
                                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                                            active
                                                ? "border-blue-600 bg-blue-600 text-white"
                                                : "border-gray-300 text-transparent"
                                        }`}
                                    >
                                        <Check className="h-3.5 w-3.5" />
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Bước 2: giá bán */}
            {selectedTicket && (
                <>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
                        {selectedTicket.ticketType?.session?.startAt && (
                            <span className="flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5 text-gray-400" />
                                {new Date(
                                    selectedTicket.ticketType.session.startAt
                                ).toLocaleString("vi-VN")}
                            </span>
                        )}
                        {selectedTicket.event?.location && (
                            <span className="flex min-w-0 items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                                <span className="line-clamp-1">
                                    {selectedTicket.event.location}
                                </span>
                            </span>
                        )}
                    </div>

                    {originalPrice > 0 && (
                        <div className="rounded-lg border border-blue-100 bg-blue-50/70 p-4">
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-medium text-blue-700">
                                    Giá vé gốc
                                </span>
                                <span className="font-semibold text-blue-700">
                                    {formatResalePrice(originalPrice)}
                                </span>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-2">
                                {suggestions.map((item) => (
                                    <button
                                        key={item.label}
                                        type="button"
                                        disabled={submitting || item.value > maxPrice}
                                        onClick={() => setPrice(item.value)}
                                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed ${
                                            price === item.value
                                                ? "border-blue-600 bg-blue-600 text-white"
                                                : "border-blue-200 bg-white text-blue-700 hover:border-blue-400 hover:bg-blue-50"
                                        }`}
                                    >
                                        {item.label} · {formatResalePrice(item.value)}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    <div>
                        <label className={FORM_PANEL_LABEL_CLASS}>
                            2. Giá bán lại
                        </label>
                        <div className="relative">
                            <CurrencyInput
                                id="sell-price"
                                value={price}
                                onChange={setPrice}
                                disabled={submitting}
                                placeholder="Nhập giá bán lại"
                                className={`${FORM_PANEL_INPUT_CLASS} pr-14`}
                            />
                            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">
                                đ
                            </span>
                        </div>

                        {price > 0 && !isOverMax && (
                            <p
                                className={`mt-2 inline-flex items-center gap-1 text-xs font-semibold ${
                                    diffPercent < 0
                                        ? "text-emerald-600"
                                        : diffPercent === 0
                                          ? "text-gray-500"
                                          : "text-amber-600"
                                }`}
                            >
                                {diffPercent < 0 ? (
                                    <TrendingDown className="h-3.5 w-3.5" />
                                ) : (
                                    <TrendingUp className="h-3.5 w-3.5" />
                                )}
                                {diffPercent === 0
                                    ? "Bằng đúng giá gốc"
                                    : diffPercent < 0
                                      ? `Thấp hơn giá gốc ${Math.abs(diffPercent)}% — bán nhanh hơn`
                                      : `Cao hơn giá gốc ${diffPercent}%`}
                            </p>
                        )}

                        <p className="mt-2 text-xs text-gray-400">
                            Giá bán lại tối đa:{" "}
                            <span className="font-semibold text-gray-600">
                                {formatResalePrice(maxPrice)}
                            </span>
                        </p>
                    </div>
                </>
            )}
        </FormPanel>
    );
}
