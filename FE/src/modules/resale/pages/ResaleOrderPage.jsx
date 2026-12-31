import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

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
import { getProfile } from "../../profile/services/profileService";
import OrderBuyerInfoCard from "../../ticket/components/OrderBuyerInfoCard";
import OrderStatusBadge from "../../ticket/components/OrderStatusBadge";
import OrderSummaryCard from "../../ticket/components/OrderSummaryCard";
import { formatDateTime } from "../../../utils/date";
import { formatVND } from "../../../utils/formatCurrency";

function money(amount) {
    return formatVND(amount);
}

/**
 * ResaleOrderPage - Trang thanh toán đơn mua vé bán lại.
 *
 * Cùng bố cục với trang thanh toán đơn hàng chính: thông tin người mua +
 * chi tiết vé bên trái, tóm tắt đơn và phương thức thanh toán bên phải.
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
    const [profile, setProfile] = useState(null);
    const [profileError, setProfileError] = useState("");
    const [agreedTerms, setAgreedTerms] = useState(false);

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

    // Thông tin người mua (hiển thị như trang thanh toán chính)
    useEffect(() => {
        let cancelled = false;
        getProfile()
            .then((response) => {
                if (!cancelled) {
                    setProfile(response.data);
                    setProfileError("");
                }
            })
            .catch((err) => {
                if (!cancelled) setProfileError(err.message || "Không thể tải thông tin cá nhân");
            });
        return () => {
            cancelled = true;
        };
    }, []);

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
            <div className="flex min-h-screen flex-col bg-white">
                <Header />
                <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
                    <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
                </main>
                <Footer />
            </div>
        );
    }

    if (error && !order) {
        return (
            <div className="flex min-h-screen flex-col bg-white">
                <Header />
                <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
                    <Alert variant="error">{error || "Không tìm thấy đơn hàng"}</Alert>
                    <Link
                        to="/resales"
                        className="mt-5 inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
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
    const seat = ticket.seat;
    const sessionStart = ticketType.session?.startAt || event.startAt;
    const isPaid = order.status === "PAID";
    const isRefundPending = order.status === "REFUND_PENDING";
    const isRefunded = order.status === "REFUNDED";
    const isCancelled = order.status === "CANCELLED";
    const isExpired = order.status === "EXPIRED";
    const isPending = order.status === "PENDING_PAYMENT";
    const canPay = isPending && agreedTerms && !paying;

    const buyerForm = {
        fullName: profile?.fullName || "",
        phone: profile?.phone || "",
        email: profile?.email || "",
    };

    return (
        <div className="flex min-h-screen flex-col bg-white">
            <Header />
            {isPending && order.expiresAt && <CountdownTimer expiresAt={order.expiresAt} />}

            <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-10">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                            Thanh toán mua vé bán lại
                        </h1>
                        {order.createdAt && (
                            <p className="mt-1 text-sm text-slate-500">
                                Ngày tạo: {formatDateTime(order.createdAt)}
                            </p>
                        )}
                    </div>
                    <OrderStatusBadge status={order.status} />
                </div>

                {(isRefundPending || isRefunded) && (
                    <Alert variant="warning" className="mt-4">
                        {isRefunded
                            ? "Đơn hàng đã được hoàn tiền. Vé không còn khả dụng để chuyển, số tiền sẽ được trả lại bạn."
                            : "Vé không còn khả dụng để chuyển (có thể đã có người khác mua hoặc đã check-in). Số tiền đã được ghi nhận và sẽ được hoàn lại bạn."}
                    </Alert>
                )}

                {(isCancelled || isExpired) && (
                    <Alert variant="error" className="mt-4">
                        {isExpired
                            ? "Đơn hàng đã hết thời gian thanh toán. Vé đã được trả lại cho người bán."
                            : "Đơn hàng đã được hủy. Vé đã được trả lại cho người bán."}
                    </Alert>
                )}

                {error && (
                    <Alert variant="error" className="mt-4">
                        {error}
                    </Alert>
                )}

                <div className="mt-8 grid gap-x-12 gap-y-10 lg:grid-cols-5">
                    <div className="space-y-10 lg:col-span-3">
                        <OrderBuyerInfoCard
                            profile={profile}
                            buyerForm={buyerForm}
                            profileError={profileError}
                        />

                        <section>
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                                    Chi tiết vé
                                </h2>
                                <span className="text-sm text-slate-500">1 vé</span>
                            </div>
                            <div className="mt-3 border-y border-slate-200 py-5">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <h3 className="text-base font-semibold text-slate-900">
                                            {event.name || "Sự kiện"}
                                        </h3>
                                        <p className="mt-1 text-sm text-slate-600">
                                            {ticketType.name || "Vé điện tử"} · Vé bán lại
                                        </p>
                                        {sessionStart && (
                                            <p className="mt-1 text-xs text-slate-500">
                                                Suất diễn: {formatDateTime(sessionStart)}
                                            </p>
                                        )}
                                        {seat && (
                                            <p className="mt-1 text-xs text-slate-500">
                                                Ghế {seat.rowLabel}
                                                {seat.seatNumber}
                                                {seat.zone?.code || seat.zone?.name ? ` · ${seat.zone.code || seat.zone.name}` : ""}
                                            </p>
                                        )}
                                        {event.location && (
                                            <p className="mt-1 text-xs text-slate-500">{event.location}</p>
                                        )}
                                    </div>
                                    <p className="text-base font-semibold text-slate-900">
                                        {money(order.totalAmount)}
                                    </p>
                                </div>
                            </div>
                        </section>

                        {isPaid && paidTicket && (
                            <section className="overflow-hidden rounded-xl border border-emerald-200 bg-white">
                                <div className="flex items-center gap-2 border-b border-emerald-100 bg-emerald-50/70 px-4 py-2.5 text-xs font-semibold text-emerald-800">
                                    Vé của bạn đã mua — mã vé và QR mới
                                </div>

                                <div className="flex flex-col items-center gap-4 p-5 sm:flex-row">
                                    {paidTicket.qrToken && (
                                        <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-2">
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
                                        <p className="text-xs font-medium text-slate-500">Mã vé</p>
                                        <p className="mt-0.5 font-mono text-base font-semibold text-slate-900">
                                            {paidTicket.ticketCode || "—"}
                                        </p>

                                        <p className="mt-3 text-xs leading-relaxed text-slate-500">
                                            Mã QR này là mã mới dành riêng cho bạn, mã cũ
                                            của người bán đã bị vô hiệu hoá.
                                        </p>

                                        <Link
                                            to="/my-tickets"
                                            className="mt-4 inline-flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                                        >
                                            Xem trong Vé của tôi
                                        </Link>
                                    </div>
                                </div>
                            </section>
                        )}
                    </div>

                    <aside className="lg:col-span-2">
                        <OrderSummaryCard order={order} totalTickets={1}>
                            {isPending && (
                                <>
                                    <div>
                                        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                                            Phương thức thanh toán
                                        </p>
                                        <div className="mt-2 divide-y divide-slate-200 border-y border-slate-200">
                                            <label className="flex cursor-pointer items-center justify-between gap-2 py-3 text-sm text-slate-700">
                                                <span className="flex items-center gap-2.5">
                                                    <input
                                                        type="radio"
                                                        name="payMethod"
                                                        checked
                                                        readOnly
                                                        className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                                                    />
                                                    Chuyển khoản ngân hàng (SePay)
                                                </span>
                                            </label>
                                        </div>
                                    </div>
                                    <label className="flex cursor-pointer select-none items-start gap-2.5 text-xs text-slate-600">
                                        <input
                                            type="checkbox"
                                            checked={agreedTerms}
                                            onChange={(e) => setAgreedTerms(e.target.checked)}
                                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                        />
                                        <span>
                                            Tôi đồng ý với{" "}
                                            <span className="font-semibold text-slate-800">Điều khoản sử dụng</span> và{" "}
                                            <span className="font-semibold text-slate-800">Chính sách mua vé</span> của
                                            VTicket.
                                        </span>
                                    </label>
                                    <button
                                        type="button"
                                        onClick={handlePayWithGateway}
                                        disabled={!canPay}
                                        className="w-full rounded-md bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {paying ? "Đang chuyển đến cổng thanh toán..." : "Thanh toán qua SePay"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setConfirmCancel(true)}
                                        className="w-full rounded-md border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:text-rose-600"
                                    >
                                        Hủy đơn và trả vé cho người bán
                                    </button>
                                </>
                            )}

                            {isPaid && (
                                <Link
                                    to="/my-tickets"
                                    className="block w-full rounded-md bg-blue-600 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-blue-700"
                                >
                                    Xem vé của tôi
                                </Link>
                            )}
                        </OrderSummaryCard>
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
