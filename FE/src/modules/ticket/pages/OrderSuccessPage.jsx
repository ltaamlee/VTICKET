import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import Header from "../../../layout/Header";
import Footer from "../../../layout/Footer";
import { Alert } from "../../../components/common/Arlet";
import { getOrder } from "../services/orderService";

function formatVnd(value) {
    return `${Number(value || 0).toLocaleString("vi-VN")} đ`;
}

function InfoLine({ label, value }) {
    return (
        <div className="flex items-start justify-between gap-4 text-sm">
            <span className="shrink-0 text-slate-500">{label}</span>
            <span className="min-w-0 break-words text-right font-medium text-slate-900">
                {value || "—"}
            </span>
        </div>
    );
}

export default function OrderSuccessPage() {
    const { id } = useParams();
    const location = useLocation();

    const [order, setOrder] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;

        getOrder(id)
            .then((response) => {
                if (!cancelled) setOrder(response.data);
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(err.message || "Không thể tải đơn hàng");
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [id]);

    return (
        <div className="flex min-h-screen flex-col bg-slate-50">
            <Header />

            <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:py-14">
                <div className="mx-auto max-w-2xl">
                    {loading && (
                        <p className="text-center text-sm text-slate-500">
                            Đang kiểm tra đơn hàng...
                        </p>
                    )}

                    {error && <Alert variant="error">{error}</Alert>}

                    {location.state?.storageError && (
                        <Alert variant="warning" className="mt-4">
                            {location.state.storageError}
                        </Alert>
                    )}

                    {order && order.status !== "PAID" && (
                        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                            <h1 className="text-lg font-semibold text-slate-900">
                                Đơn hàng chưa được xác nhận thanh toán
                            </h1>

                            <Link
                                to={`/orders/${encodeURIComponent(id)}`}
                                className="mt-5 inline-flex rounded-md border border-blue-600 bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-blue-700 hover:bg-blue-700"
                            >
                                Xem trạng thái đơn hàng
                            </Link>
                        </div>
                    )}

                    {order?.status === "PAID" && (
                        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                            {/* Tiêu đề */}
                            <div className="flex items-center gap-3 border-b border-slate-200 pb-5">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-600">
                                    ✓
                                </span>

                                <h1 className="text-lg font-semibold uppercase tracking-tight text-slate-900 sm:text-xl">
                                    Thanh toán thành công
                                </h1>
                            </div>

                            <div className="mt-6 space-y-7">
                                {/* Mã đơn hàng */}
                                <div>
                                    <InfoLine
                                        label="Mã đơn hàng"
                                        value={order.orderCode}
                                    />
                                </div>

                                {/* Thông tin khách hàng */}
                                <section>
                                    <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-900">
                                        Thông tin khách hàng
                                    </h2>

                                    <div className="mt-3 space-y-3 border-y border-slate-200 py-4">
                                        <InfoLine
                                            label="Họ tên"
                                            value={order.buyer?.fullName}
                                        />
                                        <InfoLine
                                            label="Số điện thoại"
                                            value={order.buyer?.phone}
                                        />
                                        <InfoLine
                                            label="Email"
                                            value={order.buyer?.email}
                                        />
                                    </div>
                                </section>

                                {/* Chi tiết đơn hàng */}
                                <section>
                                    <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-900">
                                        Chi tiết đơn hàng
                                    </h2>

                                    <div className="mt-3 border-y border-slate-200 py-4">
                                        <div className="space-y-3">
                                            {order.items?.map((item) => (
                                                <div
                                                    key={item.id}
                                                    className="flex items-start justify-between gap-4 text-sm"
                                                >
                                                    <span className="text-slate-600">
                                                        {item.ticketType?.name} ({item.quantity})
                                                    </span>

                                                    <span className="shrink-0 font-medium text-slate-900">
                                                        {formatVnd(item.subtotal)}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                                            <span className="text-sm font-semibold text-slate-700">
                                                Tổng cộng
                                            </span>

                                            <span className="text-lg font-bold text-blue-600">
                                                {formatVnd(order.totalAmount)}
                                            </span>
                                        </div>
                                    </div>
                                </section>

                                {/* Hành động */}
                                <Link
                                    to="/my-tickets"
                                    className="flex w-full items-center justify-center rounded-md border border-blue-600 bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:border-blue-700 hover:bg-blue-700"
                                >
                                    Xem vé của tôi
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            <Footer />
        </div>
    );
}