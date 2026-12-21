import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import Header from "../../../layout/Header";
import Footer from "../../../layout/Footer";
import { Alert } from "../../../components/common/Arlet";
import { cancelOrder, createCheckout, createPayosCheckout, getOrder, payOrderWithWallet, syncPayosOrder } from "../services/orderService";
import { getMyWallet } from "../../wallet/services/walletService";
import { formatVnd } from "../../wallet/constants/walletConstants";
import { getProfile, updateProfile } from "../../profile/services/profileService";
import BookingCountdown from "../components/BookingCountdown";
import OrderBuyerInfoCard from "../components/OrderBuyerInfoCard";
import OrderStatusBadge from "../components/OrderStatusBadge";
import OrderSummaryCard from "../components/OrderSummaryCard";
import OrderTicketCard from "../components/OrderTicketCard";

export default function OrderPage() {
    const { id } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [order, setOrder] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [paying, setPaying] = useState(false);
    const [now, setNow] = useState(null);
    const [offset, setOffset] = useState(0);
    const [profile, setProfile] = useState(null);
    const [profileError, setProfileError] = useState("");
    const [profileAttempt, setProfileAttempt] = useState(0);
    const [buyerForm, setBuyerForm] = useState({ fullName: "", phone: "", email: "" });
    const [agreedTerms, setAgreedTerms] = useState(false);
    const [walletBalance, setWalletBalance] = useState(null);
    const [payMethod, setPayMethod] = useState("SEPAY");
    const [showLeaveModal, setShowLeaveModal] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const allowLeaveRef = useRef(false);

    useEffect(() => {
        let cancelled = false;
        getMyWallet({ page: 1 })
            .then((res) => {
                if (!cancelled) setWalletBalance(res.data?.wallet?.availableBalance ?? 0);
            })
            .catch(() => {
                if (!cancelled) setWalletBalance(null);
            });
        return () => { cancelled = true; };
    }, []);

    useEffect(() => {
        let cancelled = false;
        getProfile().then((response) => {
            if (!cancelled) {
                setProfile(response.data);
                setBuyerForm({
                    fullName: response.data?.fullName || "",
                    phone: response.data?.phone || "",
                    email: response.data?.email || "",
                });
                setProfileError("");
            }
        }).catch((err) => {
            if (!cancelled) setProfileError(err.message || "Không thể tải thông tin cá nhân");
        });
        return () => { cancelled = true; };
    }, [profileAttempt]);

    useEffect(() => {
        let cancelled = false;
        let timeout;
        async function refresh() {
            try {
                // Quay về từ PayOS: đối soát chủ động với payOS trước khi tải đơn.
                if (searchParams.get("provider") === "payos" && searchParams.get("payment") === "success") {
                    await syncPayosOrder(id).catch(() => {});
                }
                const response = await getOrder(id, { sync: searchParams.get("payment") === "success" && searchParams.get("provider") !== "payos" });
                if (!cancelled) {
                    setNow(Date.now());
                    if (response.data.serverTime) setOffset(new Date(response.data.serverTime).getTime() - Date.now());
                    setOrder(response.data);
                    setError("");
                    if (response.data.status === "PAID" && (searchParams.get("payment") === "success" || response.data.id !== id)) {
                        navigate(`/orders/${encodeURIComponent(response.data.id)}/success`, { replace: true });
                        return;
                    }
                    if (response.data.status === "PENDING_PAYMENT") timeout = setTimeout(refresh, 5000);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || "Không thể tải đơn hàng");
                    timeout = setTimeout(refresh, 10000);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }
        refresh();
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => {
            cancelled = true;
            clearTimeout(timeout);
            clearInterval(timer);
        };
    }, [id, navigate, searchParams]);

    const remaining = order?.expiresAt && now !== null ? Math.max(0, Math.ceil((new Date(order.expiresAt).getTime() - now - offset) / 1000)) : 0;
    const reachedExpiry = now !== null && remaining === 0;

    useEffect(() => {
        if (order?.status !== "PENDING_PAYMENT" || !reachedExpiry) return;
        let cancelled = false;
        getOrder(id).then((response) => {
            if (!cancelled) setOrder(response.data);
        }).catch((err) => {
            if (!cancelled) setError(err.message || "Không thể cập nhật trạng thái đơn hàng");
        });
        return () => { cancelled = true; };
    }, [id, order?.status, reachedExpiry]);

    useEffect(() => {
        if (order?.status !== "PENDING_PAYMENT") return;
        window.history.pushState({ orderGuard: true }, "", window.location.href);

        function handlePopState() {
            if (allowLeaveRef.current) return;
            window.history.pushState({ orderGuard: true }, "", window.location.href);
            setShowLeaveModal(true);
        }

        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, [order?.status]);

    async function handleConfirmCancel() {
        setCancelling(true);
        try {
            await cancelOrder(id);
        } catch {
            // Proceed to leave even if already expired/cancelled
        } finally {
            allowLeaveRef.current = true;
            setShowLeaveModal(false);
            setCancelling(false);
            const eventId = order?.eventId || order?.items?.[0]?.ticketType?.event?.id;
            navigate(eventId ? `/events/${encodeURIComponent(eventId)}` : "/events", { replace: true });
        }
    }

    async function pay() {
        setPaying(true);
        setError("");
        try {
            const nextFullName = buyerForm.fullName.trim();
            const nextPhone = buyerForm.phone.trim();
            if (
                nextFullName !== (profile?.fullName || "") ||
                nextPhone !== (profile?.phone || "")
            ) {
                const updated = await updateProfile({ fullName: nextFullName, phone: nextPhone });
                if (updated?.data) setProfile(updated.data);
            }
            const response = await createCheckout(id);
            const { url, fields } = response.data;
            const target = new URL(url);
            if (target.protocol !== "https:" || !["pay.sepay.vn", "pay-sandbox.sepay.vn"].includes(target.hostname)) {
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
            setError(err.message || "Không thể chuyển đến SePay");
            setPaying(false);
        }
    }

    async function payWithWallet() {
        setPaying(true);
        setError("");
        try {
            await payOrderWithWallet(id);
            allowLeaveRef.current = true;
            navigate(`/orders/${id}`, { replace: true });
            window.location.reload();
        } catch (err) {
            setError(err.message || "Không thể thanh toán bằng ví");
            setPaying(false);
        }
    }

    async function payWithPayos() {
        setPaying(true);
        setError("");
        try {
            const response = await createPayosCheckout(id);
            const { checkoutUrl } = response.data || {};
            const target = new URL(checkoutUrl);
            if (target.protocol !== "https:") {
                throw new Error("Địa chỉ cổng thanh toán không hợp lệ");
            }
            allowLeaveRef.current = true;
            window.location.href = target.href;
        } catch (err) {
            setError(err.message || "Không thể chuyển đến PayOS");
            setPaying(false);
        }
    }

    const totalTickets = order?.items?.reduce((sum, item) => sum + (item.quantity || 0), 0) || 0;
    const canPay = order?.status === "PENDING_PAYMENT";
    const walletInsufficient =
        payMethod === "WALLET" && walletBalance !== null && walletBalance < (order?.totalAmount || 0);
    const payDisabled =
        paying ||
        remaining === 0 ||
        !profile ||
        !agreedTerms ||
        !buyerForm.fullName.trim() ||
        !buyerForm.phone.trim() ||
        !buyerForm.email.trim() ||
        walletInsufficient;

    return (
        <div className="flex min-h-screen flex-col bg-slate-50">
            <Header />
            {canPay && <BookingCountdown expiresAt={order.expiresAt} now={now === null ? null : now + offset} />}

            <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-10">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                            {order && !order.orderCode ? "Thông tin giữ vé" : "Thanh toán đơn hàng"}
                        </h1>
                        {order?.createdAt && (
                            <p className="mt-1 text-sm text-slate-500">
                                Ngày tạo: {new Date(order.createdAt).toLocaleString("vi-VN")}
                            </p>
                        )}
                    </div>
                    {order && <OrderStatusBadge status={order.status} />}
                </div>

                {loading && (
                    <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">
                        Đang tải thông tin đơn hàng...
                    </div>
                )}
                {error && (
                    <Alert variant="error" className="mt-4">
                        {error}
                    </Alert>
                )}
                {location.state?.storageError && (
                    <Alert variant="warning" className="mt-4">
                        {location.state.storageError}
                    </Alert>
                )}

                {order && (
                    <div className="mt-6 grid gap-6 lg:grid-cols-3">
                        <div className="space-y-6 lg:col-span-2">
                            <OrderBuyerInfoCard
                                editable
                                profile={profile}
                                buyerForm={buyerForm}
                                onChange={setBuyerForm}
                                profileError={profileError}
                                onRetry={() => setProfileAttempt((current) => current + 1)}
                            />

                            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                                    <h2 className="text-base font-semibold text-slate-900">Chi tiết vé</h2>
                                    <span className="text-sm font-medium text-slate-500">{totalTickets} vé</span>
                                </div>
                                <div className="divide-y divide-slate-100">
                                    {order.items.map((item) => (
                                        <OrderTicketCard key={item.id} item={item} />
                                    ))}
                                </div>
                            </section>
                        </div>

                        <aside>
                            <OrderSummaryCard order={order} totalTickets={totalTickets}>
                                {canPay && (
                                    <>
                                        <label className="flex cursor-pointer select-none items-start gap-2.5 text-xs text-slate-600">
                                            <input
                                                type="checkbox"
                                                checked={agreedTerms}
                                                onChange={(e) => setAgreedTerms(e.target.checked)}
                                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            <span>
                                                Tôi đồng ý với{" "}
                                                <Link
                                                    to="/terms-of-use"
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="font-semibold text-slate-900 hover:underline"
                                                >
                                                    Điều khoản sử dụng
                                                </Link>{" "}
                                                và{" "}
                                                <Link
                                                    to="/ticket-policy"
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="font-semibold text-slate-900 hover:underline"
                                                >
                                                    Chính sách mua vé
                                                </Link>{" "}
                                                của VTicket.
                                            </span>
                                        </label>
                                        <div className="space-y-2">
                                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Phương thức thanh toán</p>
                                            {(order.paymentOptions?.sepay ?? true) && (
                                                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50">
                                                    <span className="flex items-center gap-2">
                                                        <input
                                                            type="radio"
                                                            name="payMethod"
                                                            checked={payMethod === "SEPAY"}
                                                            onChange={() => setPayMethod("SEPAY")}
                                                            className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                                                        />
                                                        Chuyển khoản ngân hàng (SePay)
                                                    </span>
                                                </label>
                                            )}
                                            {(order.paymentOptions?.payos ?? true) && (
                                                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50">
                                                    <span className="flex items-center gap-2">
                                                        <input
                                                            type="radio"
                                                            name="payMethod"
                                                            checked={payMethod === "PAYOS"}
                                                            onChange={() => setPayMethod("PAYOS")}
                                                            className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                                                        />
                                                        Cổng PayOS (QR / thẻ)
                                                    </span>
                                                </label>
                                            )}
                                            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50">
                                                <span className="flex items-center gap-2">
                                                    <input
                                                        type="radio"
                                                        name="payMethod"
                                                        checked={payMethod === "WALLET"}
                                                        onChange={() => setPayMethod("WALLET")}
                                                        className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                                                    />
                                                    Ví điện tử VTicket
                                                </span>
                                                <span className={`font-semibold ${walletBalance === null ? "text-slate-400" : "text-emerald-600"}`}>
                                                    {walletBalance === null ? "—" : formatVnd(walletBalance)}
                                                </span>
                                            </label>
                                            {walletInsufficient && (
                                                <p className="text-xs text-red-600">
                                                    Số dư ví không đủ để thanh toán đơn này.
                                                </p>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={payMethod === "WALLET" ? payWithWallet : payMethod === "PAYOS" ? payWithPayos : pay}
                                            disabled={payDisabled}
                                            className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {paying
                                                ? "Đang xử lý..."
                                                : payMethod === "WALLET"
                                                    ? "Thanh toán bằng ví"
                                                    : payMethod === "PAYOS"
                                                        ? "Thanh toán qua PayOS"
                                                        : "Thanh toán qua SePay"}
                                        </button>
                                    </>
                                )}
                                {order.status === "EXPIRED" && (order.eventId || order.items[0]?.ticketType.event.id) && (
                                    <Link
                                        to={`/events/${encodeURIComponent(order.eventId || order.items[0].ticketType.event.id)}`}
                                        className="block w-full rounded-xl bg-slate-900 px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-slate-800"
                                    >
                                        Đặt lại vé
                                    </Link>
                                )}
                            </OrderSummaryCard>
                        </aside>
                    </div>
                )}
            </main>
            <Footer />

            {showLeaveModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 px-4 backdrop-blur-[2px]">
                    <div role="dialog" aria-modal="true" className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
                        <h2 className="text-center text-lg font-bold text-slate-900">Hủy đơn hàng?</h2>
                        <p className="mt-3 text-sm text-slate-600">Bạn có chắc chắn muốn tiếp tục?</p>
                        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
                            <li>Bạn sẽ mất vị trí mình đã lựa chọn.</li>
                            <li>Đơn hàng đang trong quá trình thanh toán hoặc đã thanh toán thành công cũng có thể bị huỷ.</li>
                        </ul>
                        <div className="mt-6 grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={handleConfirmCancel}
                                disabled={cancelling}
                                className="rounded-xl border border-rose-300 bg-white px-4 py-2.5 text-sm font-bold text-rose-500 transition hover:bg-rose-50 disabled:opacity-50"
                            >
                                {cancelling ? "Đang hủy..." : "Hủy đơn"}
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowLeaveModal(false)}
                                disabled={cancelling}
                                className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-600 disabled:opacity-50"
                            >
                                Ở lại
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
