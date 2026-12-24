import { useCallback, useEffect, useState } from "react";
import { ReceiptText, Ticket as TicketIcon, Armchair, Repeat2 } from "lucide-react";

import Button from "../button/Button";
import IconButton from "../button/IconButton";
import { Badge } from "../badge/Badge";
import DetailPanel from "../form/DetailPanel";
import { DetailSection, DetailField } from "../detail/DetailSection";
import Pagination from "../Pagination";
import SearchInput from "../toolbar/SearchInput";
import SelectFilter from "../toolbar/SelectFilter";
import Toolbar from "../toolbar/Toolbar";
import { TableStateRow } from "../table/TableState";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";
import {
    ORDER_STATUS_META,
    PAYMENT_STATUS_META,
    PAYMENT_METHOD_LABELS,
    getTicketDisplayStatus,
} from "../../../constants/orderStatus";

export const ORDER_STATUS_OPTIONS = [
    { value: "PENDING_PAYMENT", label: "Chờ thanh toán" },
    { value: "PAID", label: "Đã thanh toán" },
    { value: "EXPIRED", label: "Hết hạn" },
    { value: "CANCELLED", label: "Đã hủy" },
    { value: "REFUNDED", label: "Đã hoàn tiền" },
];

export const PAYMENT_STATUS_OPTIONS = [
    { value: "SUCCESS", label: "Thanh toán thành công" },
    { value: "FAILED", label: "Thanh toán thất bại" },
    { value: "PENDING", label: "Đang chờ cổng thanh toán" },
    { value: "REVIEW_REQUIRED", label: "Cần đối soát" },
];

const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });

export function formatOrderDate(value) {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : dateTime.format(date);
}

function renderStatus(value, metaMap = {}) {
    const meta = metaMap[value];
    if (!meta) return <span className="text-sm text-gray-500">Không xác định</span>;
    return (
        <Badge tone={meta.tone} variant="soft" size="sm" rounded="md">
            {meta.label}
        </Badge>
    );
}

export function OrderStatusBadge({ status }) {
    return renderStatus(status, ORDER_STATUS_META);
}

const INITIAL_FILTERS = {
    keyword: "", orderStatus: "", paymentStatus: "", eventId: "", fromDate: "", toDate: "",
};

function EmptyRow({ children }) {
    return <p className="px-1 py-5 text-sm text-gray-500">{children}</p>;
}

function OrderDetailView({ order, loading }) {
    if (loading || !order) {
        return <p className="py-10 text-center text-sm text-gray-500">Đang tải chi tiết đơn hàng...</p>;
    }

    const tickets = order.tickets || [];
    const lockedTickets = tickets.filter((ticket) => ticket.status === "RESERVED");
    const resaleLockedTickets = lockedTickets.filter((ticket) =>
        ["AVAILABLE", "RESERVED"].includes(ticket.resale?.status)
    );
    // Gom vé theo hạng + sự kiện để không lặp tên sự kiện ở từng dòng.
    const ticketGroups = [];
    tickets.forEach((ticket) => {
        const key = `${ticket.event || ""}::${ticket.ticketType || ""}`;
        let group = ticketGroups.find((entry) => entry.key === key);
        if (!group) {
            group = { key, event: ticket.event, ticketType: ticket.ticketType, tickets: [] };
            ticketGroups.push(group);
        }
        group.tickets.push(ticket);
    });

    return (
        <div className="space-y-4">
            <DetailSection variant="card" title="Thông tin đơn hàng">
                <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
                    <DetailField label="Mã đơn" mono>{order.orderCode}</DetailField>
                    <DetailField label="Tổng tiền">{currency.format(order.totalAmount)}</DetailField>
                    <DetailField label="Trạng thái đơn hàng">
                        {renderStatus(order.orderStatus, ORDER_STATUS_META)}
                    </DetailField>
                    <DetailField label="Trạng thái thanh toán">
                        {order.paymentStatus ? renderStatus(order.paymentStatus, PAYMENT_STATUS_META) : "Chưa có giao dịch"}
                    </DetailField>
                    <DetailField label="Ngày đặt">{formatOrderDate(order.createdAt)}</DetailField>
                    <DetailField label="Số vé">{tickets.length || order.ticketCount || "—"}</DetailField>
                </dl>
            </DetailSection>

            <DetailSection variant="card" title="Người mua">
                <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
                    <DetailField label="Họ tên">{order.buyer?.fullName || order.buyer?.username || "—"}</DetailField>
                    <DetailField label="Số điện thoại">{order.buyer?.phone || "—"}</DetailField>
                    <DetailField label="Email" className="col-span-2">{order.buyer?.email || "—"}</DetailField>
                </dl>
            </DetailSection>

            <DetailSection variant="card" title="Vé trong đơn">
                {tickets.length ? (
                    <div className="space-y-4">
                        {ticketGroups.map((group) => {
                            const item = order.items?.find(
                                (entry) => entry.ticketType === group.ticketType && entry.event === group.event
                            ) || order.items?.find((entry) => entry.ticketType === group.ticketType);
                            return (
                                <div key={group.key}>
                                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                                        <p className="min-w-0">
                                            <span className="font-semibold text-gray-900">{group.ticketType || "Vé điện tử"}</span>
                                            {group.event && (
                                                <span className="ml-2 text-xs text-gray-500">{group.event}</span>
                                            )}
                                        </p>
                                        <p className="shrink-0 text-xs text-gray-500">
                                            ×{group.tickets.length}
                                            {item?.unitPrice != null ? ` · ${currency.format(item.unitPrice)} / vé` : ""}
                                        </p>
                                    </div>
                                    <ul className="mt-2 divide-y divide-gray-100 rounded-lg border border-gray-100">
                                        {group.tickets.map((ticket) => {
                                            const display = getTicketDisplayStatus(ticket, { orderStatus: order.orderStatus });
                                            return (
                                                <li key={ticket.id} className="flex items-center gap-3 px-3 py-2.5">
                                                    <TicketIcon className="h-4 w-4 shrink-0 text-gray-300" />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate font-mono text-xs text-gray-700" title={ticket.ticketCode}>
                                                            {ticket.ticketCode}
                                                        </p>
                                                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-gray-400">
                                                            {ticket.seat && (
                                                                <span className="inline-flex items-center gap-1">
                                                                    <Armchair className="h-3 w-3" />
                                                                    {ticket.seat.zone?.name ? `${ticket.seat.zone.name} · ` : ""}
                                                                    {ticket.seat.rowLabel ? `Hàng ${ticket.seat.rowLabel} · ` : ""}
                                                                    Ghế {ticket.seat.seatNumber}
                                                                </span>
                                                            )}
                                                            {ticket.resale?.status && (
                                                                <span className="inline-flex items-center gap-1">
                                                                    <Repeat2 className="h-3 w-3" />
                                                                    {ticket.resale.status === "AVAILABLE"
                                                                        ? "Tin bán lại đang mở"
                                                                        : ticket.resale.status === "RESERVED"
                                                                          ? "Đang có người giữ chờ thanh toán bán lại"
                                                                          : ticket.resale.status === "SOLD"
                                                                            ? "Đã bán lại"
                                                                            : "Tin bán lại đã đóng"}
                                                                </span>
                                                            )}
                                                            {!ticket.seat && !ticket.resale?.status && <span>Vé không có ghế cố định</span>}
                                                        </p>
                                                    </div>
                                                    <span title={display.description} className="shrink-0">
                                                        <Badge tone={display.tone} variant="soft" size="sm" rounded="md">
                                                            {display.label}
                                                        </Badge>
                                                    </span>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>
                            );
                        })}

                        {resaleLockedTickets.length > 0 && (
                            <p className="rounded-lg border border-amber-100 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-800">
                                <span className="font-semibold">Vì sao vé đang “Đang giữ”?</span>{" "}
                                {resaleLockedTickets.length} vé đang bị khóa trên sàn bán lại: người bán đã đăng bán
                                chưa hủy tin, hoặc người mua đã đặt giữ chờ thanh toán. Vé chỉ mở lại QR (ISSUED)
                                khi hủy tin bán lại hoặc giao dịch bán lại hoàn tất — trạng thái này không có nghĩa
                                là vé chưa từng phát hành.
                            </p>
                        )}
                    </div>
                ) : order.items?.length ? (
                    <div className="divide-y divide-gray-100">
                        {order.items.map((item) => (
                            <div key={item.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2.5 text-sm">
                                <div className="min-w-0">
                                    <p className="font-medium text-gray-900">{item.ticketType}</p>
                                    <p className="truncate text-xs text-gray-500">{item.event}</p>
                                </div>
                                <div className="flex items-center gap-6 text-gray-900">
                                    <span>SL {item.quantity}</span>
                                    <span>{currency.format(item.unitPrice)} / vé</span>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : <EmptyRow>Không có vé nào trong đơn.</EmptyRow>}
            </DetailSection>

            <DetailSection variant="card" title="Thanh toán">
                {order.payments?.length ? (
                    <div className="divide-y divide-gray-100">
                        {order.payments.map((payment) => (
                            <div key={payment.id} className="grid grid-cols-1 gap-x-6 gap-y-2 py-3 sm:grid-cols-[1.2fr_1.4fr_1fr_auto] sm:items-center">
                                <div className="min-w-0">
                                    <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Phương thức</p>
                                    <p className="mt-0.5 font-medium text-gray-900">
                                        {PAYMENT_METHOD_LABELS[payment.method] || "Không xác định"}
                                    </p>
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Mã giao dịch</p>
                                    <p className="mt-0.5 break-all font-mono text-xs text-gray-900">
                                        {payment.transactionCode || "—"}
                                    </p>
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Thời gian</p>
                                    <p className="mt-0.5 text-sm text-gray-900">
                                        {formatOrderDate(payment.paidAt || payment.createdAt)}
                                    </p>
                                </div>
                                <div className="flex items-center justify-start sm:justify-end">
                                    {renderStatus(payment.status, PAYMENT_STATUS_META)}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : <EmptyRow>Chưa ghi nhận giao dịch thanh toán.</EmptyRow>}
            </DetailSection>
        </div>
    );
}


/**
 * Giao diện quản lý đơn hàng dùng chung cho Admin và Organizer.
 * Mọi ràng buộc dữ liệu (scope organizer hay toàn hệ thống) nằm ở API service được truyền vào.
 */
export default function OrderManagementView({
    title,
    description,
    listOrders,
    getOrderDetail,
    loadEvents,
    extraFilters,
}) {
    const PAGE_SIZE = useDefaultPageSize();
    const [filters, setFilters] = useState(INITIAL_FILTERS);
    const [page, setPage] = useState(1);
    const [events, setEvents] = useState([]);
    const [orders, setOrders] = useState([]);
    const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [detailId, setDetailId] = useState(null);
    const [detail, setDetail] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);

    useEffect(() => {
        loadEvents()
            .then((response) => setEvents(response.data?.events || response.data || []))
            .catch(() => setEvents([]));
    }, [loadEvents]);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        listOrders({ ...filters, page, pageSize: PAGE_SIZE })
            .then((response) => {
                if (!cancelled) {
                    setOrders(response.data?.orders || []);
                    setPagination(response.data?.pagination || { totalPages: 1, total: 0 });
                    setError("");
                }
            })
            .catch((requestError) => {
                if (!cancelled) setError(requestError.message || "Không thể tải danh sách đơn hàng.");
            })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [filters, page, listOrders, PAGE_SIZE]);

    useEffect(() => {
        if (!detailId) { setDetail(null); return undefined; }
        let cancelled = false;
        setDetailLoading(true);
        getOrderDetail(detailId)
            .then((response) => { if (!cancelled) setDetail(response.data); })
            .catch(() => { if (!cancelled) setDetail(null); })
            .finally(() => { if (!cancelled) setDetailLoading(false); });
        return () => { cancelled = true; };
    }, [detailId, getOrderDetail]);

    const setFilter = useCallback((key, value) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
        setPage(1);
    }, []);
    const resetFilters = useCallback(() => { setFilters(INITIAL_FILTERS); setPage(1); }, []);
    const advancedFilterCount = ["paymentStatus", "eventId", "fromDate", "toDate"].filter(
        (key) => filters[key]
    ).length;

    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
                <p className="mt-1 text-sm text-slate-500">{description}</p>
            </div>

            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                <Toolbar
                    onReset={resetFilters}
                    activeAdvancedCount={advancedFilterCount}
                    advanced={
                        <>
                            <SelectFilter value={filters.paymentStatus} onChange={(value) => setFilter("paymentStatus", value)} options={PAYMENT_STATUS_OPTIONS} placeholder="Tất cả thanh toán" />
                            <SelectFilter value={filters.eventId} onChange={(value) => setFilter("eventId", value)} options={events.map((event) => ({ value: event.id, label: event.name }))} placeholder="Tất cả sự kiện" />
                            {extraFilters}
                            <input type="date" value={filters.fromDate} onChange={(event) => setFilter("fromDate", event.target.value)} className="w-full min-w-0 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm sm:w-auto" aria-label="Từ ngày" />
                            <input type="date" value={filters.toDate} onChange={(event) => setFilter("toDate", event.target.value)} className="w-full min-w-0 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm sm:w-auto" aria-label="Đến ngày" />
                        </>
                    }
                >
                    <div className="min-w-0 flex-1">
                        <SearchInput value={filters.keyword} onChange={(value) => setFilter("keyword", value)} placeholder="Mã đơn, người mua, sự kiện..." />
                    </div>
                    <SelectFilter value={filters.orderStatus} onChange={(value) => setFilter("orderStatus", value)} options={ORDER_STATUS_OPTIONS} placeholder="Tất cả trạng thái đơn" />
                </Toolbar>

                <div className="table-shell">
                    <table className="admin-table w-full min-w-[1040px] table-fixed text-left text-sm text-gray-900">
                        <thead className="text-xs">
                            <tr>
                                <th className="w-12 px-3 py-4 sm:px-4">STT</th>
                                <th className="w-32 px-3 py-4 sm:px-4">Mã đơn</th>
                                <th className="w-44 px-3 py-4 sm:px-4">Người mua</th>
                                <th className="px-3 py-4 sm:px-4">Sự kiện</th>
                                <th className="w-36 px-3 py-4 sm:px-4">Trạng thái đơn</th>
                                <th className="w-40 px-3 py-4 sm:px-4">Thanh toán</th>
                                <th className="w-16 px-3 py-4 sm:px-4">Số vé</th>
                                <th className="w-32 px-3 py-4 sm:px-4">Tổng tiền</th>
                                <th className="w-36 px-3 py-4 sm:px-4">Ngày đặt</th>
                                <th className="w-24 px-2 py-4 text-center">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <TableStateRow colSpan={10} state="loading" title="Đang tải danh sách đơn hàng..." />
                            ) : error ? (
                                <TableStateRow colSpan={10} state="error" description={error} />
                            ) : orders.length === 0 ? (
                                <TableStateRow colSpan={10} state="empty" title="Không có đơn hàng phù hợp" />
                            ) : (
                                orders.map((order, index) => (
                                    <tr key={order.id} className="hover:bg-gray-50">
                                        <td className="px-3 py-4 sm:px-4">{(page - 1) * PAGE_SIZE + index + 1}</td>
                                        <td className="truncate px-3 py-4 font-medium sm:px-4">{order.orderCode}</td>
                                        <td className="px-3 py-4 sm:px-4">
                                            <div className="truncate font-medium">{order.buyer?.fullName || order.buyer?.username || "—"}</div>
                                            <div className="mt-1 truncate text-xs text-gray-500">{order.buyer?.email}</div>
                                        </td>
                                        <td className="truncate px-3 py-4 sm:px-4">{order.events?.map((event) => event.name).join(", ") || "—"}</td>
                                        <td className="px-3 py-4 sm:px-4"><OrderStatusBadge status={order.orderStatus} /></td>
                                        <td className="px-3 py-4 sm:px-4">
                                            <div className="truncate text-xs">{order.paymentStatus || "Chưa có"}{order.paymentMethod ? ` · ${order.paymentMethod}` : ""}</div>
                                            {order.paidAt && <div className="mt-1 truncate text-xs text-gray-500">{formatOrderDate(order.paidAt)}</div>}
                                        </td>
                                        <td className="px-3 py-4 sm:px-4">{order.ticketCount}</td>
                                        <td className="px-3 py-4 sm:px-4">{currency.format(order.totalAmount)}</td>
                                        <td className="px-3 py-4 sm:px-4">{formatOrderDate(order.createdAt)}</td>
                                        <td className="px-2 py-4">
                                            <div className="flex items-center justify-center gap-1.5">
                                                <IconButton
                                                    icon="view"
                                                    variant="view"
                                                    title="Xem chi tiết đơn"
                                                    onClick={() => setDetailId(order.id)}
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <Pagination page={page} totalPages={pagination.totalPages} onPageChange={setPage} />
            </section>

            {detailId && (
                <DetailPanel
                    icon={ReceiptText}
                    title="Chi tiết đơn hàng"
                    size="xl"
                    onClose={() => setDetailId(null)}
                    footer={<Button type="button" variant="secondary" onClick={() => setDetailId(null)}>Đóng</Button>}
                >
                    <OrderDetailView order={detail} loading={detailLoading} />
                </DetailPanel>
            )}
        </div>
    );
}
