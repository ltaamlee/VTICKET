import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Clock, Ticket, Landmark, } from "lucide-react";

import Header from "../../../layout/Header";
import Footer from "../../../layout/Footer";
import { Alert } from "../../../components/common/Arlet";
import ConfirmModal from "../../../components/common/ConfirmModal";
import CountdownTimer from "../../../components/common/countdown/CountdownTimer";
import { useAlert } from "../../../contexts/AlertContext";
import {
    cancelResalePurchaseOrder,
    checkoutResalePurchaseOrder,
    getResalePurchaseOrder,
} from "../services/resaleService";
import { formatResalePrice } from "../constants/resaleConstants";

function money(amount) {
    return `${Number(amount || 0).toLocaleString("vi-VN")} đ`;
}

/**
 * ResaleOrderPage - Trang thanh toán đơn mua vé bán lại.
 *
 * Thanh toán qua cổng ngân hàng (SePay).
 * Chỉ khi thanh toán thành công, vé mới được chuyển sang tài khoản
 * người mua kèm mã vé và QR MỚI.
 */
export default function ResaleOrderPage() {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { notifyError } = useAlert();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [paying, setPaying] = useState(false);
    const [paidTicket, setPaidTicket] = useState(null);
    const [confirmCancel, setConfirmCancel] = useState(false);

    const isReturnFromGateway = searchParams.get("payment") === "success";

    // Theo dõi trạng thái mới nhất để release vé đúng lúc rời trang.
    // Không release khi đang chuyển sang cổng thanh toán (SePay) hoặc vừa
    // quay lại từ cổng, vì lúc đó người dùng vẫn đang thanh toán.
    const orderRef = useRef(null);
    const gatewayReturnRef = useRef(isReturnFromGateway);
    const leavingForGatewayRef = useRef(false);
    const cancelledManuallyRef = useRef(false);
    orderRef.current = order;
    gatewayReturnRef.current = isReturnFromGateway;

    // Tải đơn hàng
    useEffect(() => {
        let cancelled = false;
        let timeout;

        async function fetchOrder(options = {}) {
            try {
                if (!options.silent) setLoading(true);
                setError("");

                const response = await getResalePurchaseOrder(orderId, {
                    sync: Boolean(options.sync),
                });
                if (!cancelled) {
                    setOrder(response.data);
                    // Sau khi quay lại từ cổng thanh toán: hiển thị mã vé + QR mới
                    // ngay trên trang này.
                    setPaidTicket(response.data?.resale?.ticket ?? null);

                    // Đơn vẫn chờ thanh toán -> poll lại, vì IPN của SePay
                    // có thể đến trễ, không cần chờ tối đển thấng báo.
                    if (response.data?.status === "PENDING_PAYMENT") {
                        timeout = setTimeout(() => fetchOrder({ silent: true }), 5000);
                    }
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || "Không thể tải thông tin đơn hàng");
                    timeout = setTimeout(() => fetchOrder({ silent: true }), 10000);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        // Lần đầu tiên đồi soát với SePay nếu vừa quay lại từ cổng thanh toán.
        fetchOrder({ sync: isReturnFromGateway });

        return () => {
            cancelled = true;
            if (timeout) clearTimeout(timeout);
            // Rời trang bằng điều hướng nội bộ (nút khác, back SPA): release vé.
            if (
                !leavingForGatewayRef.current &&
                !gatewayReturnRef.current &&
                !cancelledManuallyRef.current
            ) {
                const current = orderRef.current;
                if (current?.status === "PENDING_PAYMENT") {
                    cancelResalePurchaseOrder(orderId, { keepalive: true }).catch(() => {});
                }
            }
        };
    }, [orderId, isReturnFromGateway]);

    // Giải phóng vé ngay khi người dùng rời trang thanh toán (quay lại, đóng tab,
    // reload) thay vì đợi cron hết hạn: tin bán không bị kẹt ở trạng tháiRESERVED.
    useEffect(() => {
        const releaseOnLeave = () => {
            if (leavingForGatewayRef.current || gatewayReturnRef.current) return;
            const current = orderRef.current;
            if (current?.status !== "PENDING_PAYMENT") return;

            cancelResalePurchaseOrder(orderId, { keepalive: true }).catch(() => {
                // Bỏ qua: cron expireDueResaleOrders vẫn xử lý nếu request không gửi được.
            });
        };

        window.addEventListener("pagehide", releaseOnLeave);
        return () => window.removeEventListener("pagehide", releaseOnLeave);
    }, [orderId, isReturnFromGateway]);

    const handlePayWithGateway = async () => {
        try {
            leavingForGatewayRef.current = true;
            setPaying(true);
            setError("");

            const response = await checkoutResalePurchaseOrder(orderId);
            const { url, fields } = response.data;

            const target = new URL(url);
            if (
                target.protocol !== "https:" ||
                !["pay.sepay.vn", "pay-sandbox.sepay.vn"].includes(target.hostname)
            ) {
                throw new Error("Địa chỉ cổng thanh toán không hợp lệ");
            }

            const form = document.createElement("form");
            form.method = "POST";
            form.action = target.href;

            for (const [name, value] of Object.entries(fields)) {
                const input = document.createElement("input");
                input.type = "hidden";
                input.name = name;
                input.value = String(value);
                form.appendChild(input);
            }

            document.body.appendChild(form);
            form.submit();
            form.remove();
        } catch (err) {
            leavingForGatewayRef.current = false;
            notifyError(err.message || "Không thể chuyển đến cổng thanh toán");
            setPaying(false);
        }
    };

    const handleCancel = async () => {
        cancelledManuallyRef.current = true;
        try {
            await cancelResalePurchaseOrder(orderId);
        } catch {
            // Bỏ qua lỗi, điều hướng về sàn bán lại
        }
        navigate("/resales", { replace: true });
    };

    if (loading) {
        return (
            <div className="flex min-h-screen flex-col bg-gray-50">
                <Header />
                <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
                    <div className="h-80 animate-pulse rounded-xl border border-gray-200 bg-white" />
                </main>
                <Footer />
            </div>
        );
    }

    if (error && !order) {
        return (
            <div className="flex min-h-screen flex-col bg-gray-50">
                <Header />
                <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-semibold text-rose-700">
                        {error || "Không tìm thấy đơn hàng"}
                    </div>
                    <Link
                        to="/resales"
                        className="mt-5 inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Quay lại sàn vé bán lại
                    </Link>
                </main>
                <Footer />
            </div>
        );
    }

    if (!order) return null;

    const ticket = order.resale?.ticket || {};
    const event = ticket.event || {};
    const ticketType = ticket.ticketType || {};
    const isPaid = order.status === "PAID";
    const isRefundPending = order.status === "REFUND_PENDING";
    const isRefunded = order.status === "REFUNDED";
    const isCancelled = order.status === "CANCELLED";
    const isExpired = order.status === "EXPIRED";
    const isPending = order.status === "PENDING_PAYMENT";

    return (
        <div className="flex min-h-screen flex-col bg-gray-50">
            <Header />

            <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
                <button
                    type="button"
                    onClick={handleCancel}
                    className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-gray-600 transition hover:text-blue-600"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Quay lại sàn vé bán lại
                </button>

                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
                        Thanh toán mua vé bán lại
                    </h1>

                    <span
                        className={`inline-flex items-center rounded-full border px-3.5 py-1 text-sm font-semibold ${
                            isPaid
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : isRefundPending
                                ? "border-amber-200 bg-amber-50 text-amber-700"
                                : isRefunded
                                ? "border-gray-200 bg-gray-50 text-gray-700"
                                : isCancelled || isExpired
                                ? "border-rose-200 bg-rose-50 text-rose-700"
                                : "border-amber-200 bg-amber-50 text-amber-700"
                        }`}
                    >
                        {isPaid
                            ? "Đã thanh toán"
                            : isRefundPending
                            ? "Đang chờ hoàn tiền"
                            : isRefunded
                            ? "Đã hoàn tiền"
                            : isCancelled
                            ? "Đã hủy"
                            : isExpired
                            ? "Đã hết hạn"
                            : "Chờ thanh toán"}
                    </span>
                </div>

                {(isRefundPending || isRefunded) && (
                    <Alert variant="warning" className="mb-5">
                        {isRefunded
                            ? "Đơn hàng đã được hoàn tiền. Vé không còn khả dụng để chuyển, số tiền sẽ được trả lại bạn."
                            : "Vé không còn khả dụng để chuyển (có thể đã có người khác mua hoặc đã check-in). Số tiền đã được ghi nhận và sẽ được hoàn lại bạn."}
                    </Alert>
                )}

                {(isCancelled || isExpired) && (
                    <Alert variant="error" className="mb-5">
                        {isExpired
                            ? "Đơn hàng đã hết thời gian thanh toán. Vé đã được trả lại cho người bán."
                            : "Đơn hàng đã được hủy. Vé đã được trả lại cho người bán."}
                    </Alert>
                )}

                {error && (
                    <Alert variant="error" className="mb-5">
                        {error}
                    </Alert>
                )}

                {/* Đồng hồ giữ dùng component dùng chung */}
                {isPending && order.expiresAt && (
                    <CountdownTimer expiresAt={order.expiresAt}>
                        {(countdown) => (
                            <div
                                className={`mb-5 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold ${
                                    countdown.remainingSeconds < 120
                                        ? "border-rose-200 bg-rose-50 text-rose-700"
                                        : "border-amber-200 bg-amber-50 text-amber-700"
                                }`}
                            >
                                <Clock className="h-4 w-4 shrink-0" />
                                Vé đang được giữ cho bạn. Vui lòng thanh toán trong{" "}
                                {countdown.minutes}:{countdown.seconds}
                                {" "}— hết thời gian vé sẽ được trả lại người bán.
                            </div>
                        )}
                    </CountdownTimer>
                )}

                {/* Vé vừa mua: mã vé + QR mới */}
                {isPaid && paidTicket && (
                    <div className="mb-6 overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-sm">
                        <div className="flex items-center gap-2 border-b border-emerald-100 bg-emerald-50/70 px-4 py-2.5 text-xs font-semibold text-emerald-800">
                            <Ticket className="h-4 w-4" />
                            Vé của bạn đã mua — mã vé và QR mới
                        </div>

                        <div className="flex flex-col items-center gap-4 p-5 sm:flex-row">
                            {paidTicket.qrToken && (
                                <div className="shrink-0 rounded-xl border border-gray-200 bg-white p-2">
                                    <img
                                        src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(
                                            paidTicket.qrToken
                                        )}`}
                                        alt={`QR vé ${paidTicket.ticketCode || ""}`}
                                        className="h-32 w-32 rounded object-contain"
                                    />
                                </div>
                            )}

                            <div className="min-w-0 flex-1 text-center sm:text-left">
                                <p className="text-xs font-medium text-gray-500">
                                    Mã vé
                                </p>
                                <p className="mt-0.5 font-mono text-base font-semibold text-gray-900">
                                    {paidTicket.ticketCode || "—"}
                                </p>

                                <p className="mt-3 text-xs leading-relaxed text-gray-500">
                                    Mã QR này là mã mới dành riêng cho bạn, mã cũ
                                    của người bán đã bị vô hiệu hoá.
                                </p>

                                <Link
                                    to="/my-tickets"
                                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                                >
                                    <Ticket className="h-3.5 w-3.5" />
                                    Xem trong Vé của tôi
                                </Link>
                            </div>
                        </div>
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
                    {/* Cột trái: chi tiết vé + phương thức thanh toán */}
                    <div className="space-y-6">
                        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                            {event.thumbnailUrl && (
                                <div className="h-44 w-full overflow-hidden bg-gray-100">
                                    <img
                                        src={event.thumbnailUrl}
                                        alt={event.name || "Sự kiện"}
                                        className="h-full w-full object-cover"
                                        loading="lazy"
                                    />
                                </div>
                            )}

                            <div className="space-y-3 p-6">
                                <h2 className="text-lg font-semibold text-gray-900">
                                    {event.name || "Sự kiện"}
                                </h2>

                                <div className="flex flex-wrap gap-2">
                                    <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                                        {ticketType.name || "Vé điện tử"}
                                    </span>
                                    {ticket.seat && (
                                        <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-xs font-semibold text-gray-700">
                                            Ghế {ticket.seat.rowLabel}
                                            {ticket.seat.seatNumber}
                                        </span>
                                    )}
                                </div>

                                {event.startAt && (
                                    <p className="flex items-center gap-1.5 text-xs text-gray-500">
                                        <Clock className="h-3.5 w-3.5 text-gray-400" />
                                        {new Date(
                                            event.startAt
                                        ).toLocaleString("vi-VN")}
                                    </p>
                                )}
                            </div>
                        </section>

                        {/* Phương thức thanh toán */}
                        {!isPaid && (
                            <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                                <h2 className="mb-4 border-b border-gray-100 pb-3 text-base font-semibold text-gray-900">
                                    Phương thức thanh toán
                                </h2>

                                <div className="rounded-xl border border-blue-500 bg-blue-50/60 p-4">
                                    <div className="flex items-start gap-3">
                                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-600 text-white">
                                            <Landmark className="h-4.5 w-4.5" />
                                        </span>

                                        <div className="min-w-0 flex-1">
                                            <p className="block text-sm font-semibold text-gray-900">
                                                Cổng thanh toán ngân hàng (SePay)
                                            </p>
                                            <p className="mt-0.5 block text-xs text-gray-500">
                                                Chuyển khoản qua ngân hàng / ví MoMo,
                                                VNPay, PayOS
                                            </p>
                                        </div>

                                        <span className="mt-1 h-4 w-4 shrink-0 rounded-full border-2 border-blue-600 bg-blue-600" />
                                    </div>
                                </div>
                            </section>
                        )}
                    </div>

                    {/* Cột phải: tóm tắt & thanh toán */}
                    <aside className="lg:sticky lg:top-24 lg:self-start">
                        <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                            <h2 className="border-b border-gray-100 pb-3 text-base font-semibold text-gray-900">
                                Tóm tắt đơn hàng
                            </h2>

                            <dl className="space-y-3 text-sm">
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-gray-500">Mã đơn</dt>
                                    <dd className="font-mono text-xs font-semibold text-gray-900">
                                        {order.orderCode}
                                    </dd>
                                </div>

                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-gray-500">Giá vé</dt>
                                    <dd className="font-semibold text-gray-900">
                                        {formatResalePrice(order.totalAmount)}
                                    </dd>
                                </div>

                                <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-3 text-base font-semibold text-gray-900">
                                    <dt>Tổng thanh toán</dt>
                                    <dd className="text-blue-600">
                                        {money(order.totalAmount)}
                                    </dd>
                                </div>
                            </dl>

                            {isPending && (
                                <div className="space-y-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={handlePayWithGateway}
                                        disabled={paying}
                                        className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {paying
                                            ? "Đang chuyển đến cổng thanh toán..."
                                            : "Thanh toán qua cổng ngân hàng"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setConfirmCancel(true)}
                                        className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-xs font-semibold text-gray-700 transition hover:border-rose-300 hover:text-rose-600"
                                    >
                                        Hủy đơn và trả vé cho người bán
                                    </button>
                                </div>
                            )}

                            {isPaid && (
                                <Link
                                    to="/my-tickets"
                                    className="block w-full rounded-xl bg-emerald-600 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-emerald-700"
                                >
                                    <CheckCircle2 className="mr-1.5 inline h-4 w-4" />
                                    Xem vé của tôi
                                </Link>
                            )}
                        </div>
                    </aside>
                </div>
            </main>

            <Footer />

            <ConfirmModal
                isOpen={confirmCancel}
                onClose={() => setConfirmCancel(false)}
                onConfirm={handleCancel}
                title="Hủy đơn bán lại?"
                message="Bạn có chắc muốn hủy đơn này?"
                description="Vé sẽ được trả lại cho người bán và bạn sẽ quay về sàn vé bán lại. Hành động này không thể hoàn tác."
                variant="danger"
                confirmText="Hủy đơn"
                cancelText="Giữ đơn"
            />
        </div>
    );
}
