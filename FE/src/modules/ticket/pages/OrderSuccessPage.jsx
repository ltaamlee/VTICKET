import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import Header from "../../../layout/Header";
import Footer from "../../../layout/Footer";
import { Alert } from "../../../components/common/Arlet";
import { getOrder } from "../services/orderService";
import OrderBuyerInfoCard from "../components/OrderBuyerInfoCard";
import OrderETicket from "../components/OrderETicket";

export default function OrderSuccessPage() {
    const { id } = useParams();
    const location = useLocation();
    const [order, setOrder] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        getOrder(id).then((response) => {
            if (!cancelled) setOrder(response.data);
        }).catch((err) => {
            if (!cancelled) setError(err.message || "Không thể tải đơn hàng");
        }).finally(() => {
            if (!cancelled) setLoading(false);
        });
        return () => { cancelled = true; };
    }, [id]);

    const totalTickets = order?.items?.reduce((sum, item) => sum + (item.quantity || 0), 0) || 0;

    // Mỗi vé phát hành là một e-ticket riêng; nếu chưa có vé cụ thể thì hiển thị theo hạng vé.
    const eTickets = (order?.items || []).flatMap((item) => {
        const base = {
            eventName: item.ticketType?.event?.name,
            sessionAt: item.ticketType?.session?.startAt || item.ticketType?.event?.startAt,
            ticketTypeName: item.ticketType?.name,
            zoneName: item.ticketType?.zone?.name,
        };
        const tickets = item.tickets || [];
        if (tickets.length === 0) return [{ ...base, key: `item-${item.id}` }];
        return tickets.map((ticket) => ({
            ...base,
            key: ticket.ticketCode,
            ticketCode: ticket.ticketCode,
            qrToken: ticket.qrToken,
            seatLabel: ticket.seat ? `${ticket.seat.rowLabel}${ticket.seat.seatNumber}` : "",
        }));
    });

    return (
        <div className="flex min-h-screen flex-col bg-slate-50">
            <Header />
            <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
                {loading && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">
                        Đang kiểm tra đơn hàng...
                    </div>
                )}
                {error && <Alert variant="error">{error}</Alert>}
                {location.state?.storageError && (
                    <Alert variant="warning" className="mt-4">
                        {location.state.storageError}
                    </Alert>
                )}

                {order && order.status !== "PAID" && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                        <h1 className="text-xl font-bold text-slate-900">Đơn hàng chưa được xác nhận thanh toán</h1>
                        <Link
                            className="mt-5 inline-flex rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
                            to={`/orders/${encodeURIComponent(id)}`}
                        >
                            Xem trạng thái đơn hàng
                        </Link>
                    </div>
                )}

                {order?.status === "PAID" && (
                    <div className="space-y-6">
                        {/* Tiêu đề thanh toán thành công */}
                        <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-xl font-bold text-white">
                                        ✓
                                    </span>
                                    <div>
                                        <h1 className="text-xl font-bold text-slate-900">Thanh toán thành công</h1>
                                        <p className="mt-0.5 text-sm text-slate-500">
                                            {order.paidAt
                                                ? `Đã thanh toán lúc ${new Date(order.paidAt).toLocaleString("vi-VN")}`
                                                : "Đơn hàng đã được thanh toán"}
                                        </p>
                                    </div>
                                </div>
                                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 font-mono text-sm font-bold text-emerald-800">
                                    {order.orderCode}
                                </span>
                            </div>

                            <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-5 text-sm sm:grid-cols-3">
                                <div>
                                    <dt className="text-xs font-medium text-slate-500">Mã đơn hàng</dt>
                                    <dd className="mt-1 font-mono font-semibold text-slate-900">{order.orderCode}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs font-medium text-slate-500">Số lượng vé</dt>
                                    <dd className="mt-1 font-semibold text-slate-900">{totalTickets} vé</dd>
                                </div>
                                <div>
                                    <dt className="text-xs font-medium text-slate-500">Tổng thanh toán</dt>
                                    <dd className="mt-1 font-semibold text-emerald-700">
                                        {Number(order.totalAmount || 0).toLocaleString("vi-VN")} đ
                                    </dd>
                                </div>
                            </dl>
                        </div>

                        {/* Danh sách vé điện tử */}
                        <section className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h2 className="text-base font-semibold text-slate-900">Vé điện tử của bạn</h2>
                                <span className="text-sm text-slate-500">{totalTickets} vé</span>
                            </div>

                            <div className="grid gap-5 sm:grid-cols-2">
                            {eTickets.map((ticket, index) => (
                                <OrderETicket
                                    key={ticket.key}
                                    index={index}
                                    buyerName={order.buyer?.fullName || ""}
                                    eventName={ticket.eventName}
                                    sessionAt={ticket.sessionAt}
                                    ticketTypeName={ticket.ticketTypeName}
                                    zoneName={ticket.zoneName}
                                    seatLabel={ticket.seatLabel}
                                    orderCode={index === 0 ? order.orderCode : ""}
                                    ticketCode={ticket.ticketCode}
                                    qrToken={ticket.qrToken}
                                />
                            ))}
                            </div>
                        </section>

                        {/* Thông tin người mua (chỉ đọc) */}
                        <OrderBuyerInfoCard
                            profile={order.buyer || {}}
                            buyerForm={{
                                fullName: order.buyer?.fullName || "",
                                phone: order.buyer?.phone || "",
                                email: order.buyer?.email || "",
                            }}
                        />

                        <div className="flex flex-wrap gap-3">
                            <Link
                                to="/my-tickets"
                                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
                            >
                                Xem vé của tôi
                            </Link>
                            <Link
                                to={`/orders/${encodeURIComponent(id)}`}
                                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                                Chi tiết đơn hàng
                            </Link>
                        </div>
                    </div>
                )}
            </main>
            <Footer />
        </div>
    );
}
