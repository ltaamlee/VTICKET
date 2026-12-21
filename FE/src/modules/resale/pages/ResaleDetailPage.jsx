import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import Header from "../../../layout/Header";
import Footer from "../../../layout/Footer";
import ConfirmModal from "../../../components/common/ConfirmModal";
import ResalePurchaseConfirmModal from "../components/ResalePurchaseConfirmModal";
import { Alert } from "../../../components/common/Arlet";
import { Badge } from "../../../components/common/badge/Badge";
import {
    cancelResaleListing,
    getResaleListing,
    getResaleListingDetail,
    purchaseResaleListing,
} from "../services/resaleService";
import { getResaleStatus, getResaleEventDate, formatResaleDateTime, formatResalePrice } from "../constants/resaleConstants";
import { ORDER_STATUS_META } from "../../ticket/components/OrderStatusBadge";
import { useAuth } from "../../../contexts/AuthContext";

function InfoItem({ label, value, mono = false }) {
    return (
        <div>
            <p className="text-xs font-medium text-slate-400">{label}</p>
            <p className={`mt-1 text-sm text-slate-800 ${mono ? "font-mono" : "font-medium"}`}>
                {value || "—"}
            </p>
        </div>
    );
}

const SCOPE_META = {
    SELLER: { label: "Tin bạn đăng bán", tone: "warning" },
    BUYER: { label: "Vé bạn đã mua", tone: "success" },
    ORGANIZER: { label: "Sự kiện bạn tổ chức", tone: "info" },
    ADMIN: { label: "Chế độ quản trị", tone: "purple" },
};

export default function ResaleDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isAuthenticated, user } = useAuth();

    const [listing, setListing] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [confirmOpen, setConfirmOpen] = useState(false);
    const [cancelOpen, setCancelOpen] = useState(false);
    const [purchasing, setPurchasing] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const [purchaseError, setPurchaseError] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            if (isAuthenticated) {
                try {
                    const res = await getResaleListingDetail(id);
                    setListing(res.data);
                    return;
                } catch {
                    // Không có quyền theo vai trò (hoặc tin đã khóa) ->
                    // quay về chế độ công khai như khách.
                }
            }

            const publicRes = await getResaleListing(id);
            setListing(publicRes.data);
        } catch (err) {
            setError(err.message || "Không thể tải thông tin vé bán lại");
        } finally {
            setLoading(false);
        }
    }, [id, isAuthenticated]);

    useEffect(() => {
        load();
    }, [load]);

    const handlePurchase = async () => {
        try {
            setPurchasing(true);
            setPurchaseError("");

            // Tạo đơn hàng thanh toán (vé được giữ lại cho người mua).
            // Vé chỉ chuyển sang tài khoản sau khi thanh toán thành công.
            const res = await purchaseResaleListing(id);
            const orderId = res?.data?.id;

            if (!orderId) {
                throw new Error("Không tạo được đơn mua vé bán lại");
            }

            setConfirmOpen(false);
            navigate(`/resales/orders/${encodeURIComponent(orderId)}`);
        } catch (err) {
            setPurchaseError(err.message || "Không thể mua vé. Vui lòng thử lại.");
        } finally {
            setPurchasing(false);
        }
    };

    const handleCancelListing = async () => {
        try {
            setCancelling(true);
            setPurchaseError("");
            await cancelResaleListing(id);
            setCancelOpen(false);
            await load();
        } catch (err) {
            setPurchaseError(err.message || "Không thể hủy tin bán vé.");
        } finally {
            setCancelling(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-screen flex-col bg-slate-50">
                <Header />
                <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
                    <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
                </main>
                <Footer />
            </div>
        );
    }

    if (error || !listing) {
        return (
            <div className="flex min-h-screen flex-col bg-slate-50">
                <Header />
                <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
                    <Alert variant="error">{error || "Không tìm thấy tin bán vé"}</Alert>
                    <Link
                        to="/resales"
                        className="mt-5 inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Quay lại danh sách
                    </Link>
                </main>
                <Footer />
            </div>
        );
    }

    const ticket = listing.ticket || {};
    const event = ticket.event || {};
    const ticketType = ticket.ticketType || {};
    const seat = ticket.seat;
    const order = listing.order || {};
    const status = getResaleStatus(listing.status);
    const eventDate = getResaleEventDate(listing);
    const scope = listing.viewer?.scope || "PUBLIC";
    const canManage = Boolean(listing.viewer?.canManage);
    const canViewTicketCode = Boolean(listing.viewer?.canViewTicketCode);

    const sellerName = listing.seller?.profile?.fullName || listing.seller?.username || "Người dùng VTicket";

    const isOwnListing = scope === "SELLER" || (user?.id && listing.sellerId === user.id);
    const isSold = listing.status !== "AVAILABLE";

    const handleBuyClick = () => {
        if (!isAuthenticated) {
            navigate("/login", { state: { from: `/resales/${id}` } });
            return;
        }
        setPurchaseError("");
        setConfirmOpen(true);
    };

    return (
        <div className="flex min-h-screen flex-col bg-slate-50">
            <Header />

            <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
                <Link
                    to="/resales"
                    className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Quay lại danh sách vé bán lại
                </Link>

                <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                        {event.thumbnailUrl && (
                            <div className="h-52 w-full overflow-hidden bg-slate-100 sm:h-64">
                                <img
                                    src={event.thumbnailUrl}
                                    alt={event.name || "Sự kiện"}
                                    className="h-full w-full object-cover"
                                />
                            </div>
                        )}

                        <div className="p-6 sm:p-8">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-rose-500">
                                        Vé bán lại
                                    </p>
                                    <h1 className="mt-1 text-xl font-semibold leading-snug text-slate-900 sm:text-2xl">
                                        {event.name || "Sự kiện"}
                                    </h1>
                                </div>
                                <Badge tone={status.tone} variant="outline">
                                    {status.label}
                                </Badge>
                            </div>

                            {SCOPE_META[scope] && (
                                <div className="mt-3">
                                    <Badge tone={SCOPE_META[scope].tone} size="xs">
                                        {SCOPE_META[scope].label}
                                    </Badge>
                                </div>
                            )}

                            <div className="mt-8 border-t border-slate-100 pt-6">
                                <h2 className="text-sm font-semibold text-slate-900">Thông tin vé</h2>
                                <div className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                                    <InfoItem label="Loại vé" value={ticketType.name || "Vé điện tử"} />
                                    <InfoItem
                                        label="Thời gian"
                                        value={formatResaleDateTime(ticketType.session?.startAt)}
                                    />
                                    <InfoItem label="Địa điểm" value={event.location} />
                                    {seat && (
                                        <InfoItem
                                            label="Ghế"
                                            value={`${seat.rowLabel}${seat.seatNumber}${
                                                seat.zone?.name ? ` · ${seat.zone.name}` : ""
                                            }`}
                                        />
                                    )}
                                    {canViewTicketCode && ticket.ticketCode && (
                                        <InfoItem label="Mã vé" value={ticket.ticketCode} mono />
                                    )}
                                </div>
                            </div>

                            <div className="mt-8 border-t border-slate-100 pt-6">
                                <h2 className="text-sm font-semibold text-slate-900">Thông tin giao dịch</h2>
                                <div className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                                    <InfoItem label="Người đăng bán" value={sellerName} />
                                    <InfoItem
                                        label="Thời điểm đăng bán"
                                        value={formatResaleDateTime(listing.createdAt)}
                                    />
                                    {eventDate && (
                                        <InfoItem label="Thời gian sự kiện" value={formatResaleDateTime(eventDate)} />
                                    )}
                                </div>
                            </div>

                            {(scope === "SELLER" || scope === "BUYER") && order?.orderCode && (
                                <div className="mt-8 border-t border-slate-100 pt-6">
                                    <div className="flex items-center justify-between gap-3">
                                        <h2 className="text-sm font-semibold text-slate-900">
                                            Đơn mua vé bán lại
                                        </h2>
                                        {order.id && (
                                            <Link
                                                to={`/resales/orders/${encodeURIComponent(order.id)}`}
                                                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                                            >
                                                Xem chi tiết
                                                <ArrowLeft className="h-3 w-3 rotate-180" />
                                            </Link>
                                        )}
                                    </div>
                                    <div className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                                        <InfoItem label="Mã đơn" value={order.orderCode} mono />
                                        <InfoItem
                                            label="Trạng thái đơn"
                                            value={
                                                <Badge
                                                    tone={
                                                        order.status === "PAID"
                                                            ? "success"
                                                            : order.status === "PENDING_PAYMENT"
                                                              ? "warning"
                                                              : "neutral"
                                                    }
                                                >
                                                    {ORDER_STATUS_META[order.status]?.label || "Không xác định"}
                                                </Badge>
                                            }
                                        />
                                        <InfoItem
                                            label="Tổng tiền"
                                            value={formatResalePrice(order.totalAmount)}
                                        />
                                        {scope === "SELLER" && (
                                            <InfoItem
                                                label="Bạn nhận được"
                                                value={formatResalePrice(order.sellerAmount)}
                                            />
                                        )}
                                        <InfoItem label="Thanh toán lúc" value={formatResaleDateTime(order.paidAt)} />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <aside className="lg:sticky lg:top-24 lg:self-start">
                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <p className="text-sm text-slate-500">Giá bán lại</p>
                            <p className="mt-1 text-3xl font-bold tracking-tight text-rose-600">
                                {formatResalePrice(listing.price)}
                            </p>
                            {ticketType.price > 0 && (
                                <p className="mt-2 text-xs text-slate-500">
                                    Giá gốc:{" "}
                                    <span className="font-medium text-slate-800">
                                        {formatResalePrice(ticketType.price)}
                                    </span>
                                </p>
                            )}

                            <div className="mt-6 border-t border-slate-100 pt-6">
                                {purchaseError && (
                                    <Alert variant="error" className="mb-3 px-3 py-2 text-xs">
                                        {purchaseError}
                                    </Alert>
                                )}

                                {isOwnListing ? (
                                    <div className="space-y-3">
                                        <p className="text-sm text-slate-500">Đây là tin bán của chính bạn.</p>
                                        {canManage && (
                                            <button
                                                type="button"
                                                onClick={() => setCancelOpen(true)}
                                                className="w-full rounded-lg border border-rose-200 bg-rose-50 px-5 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-100"
                                            >
                                                Hủy tin bán vé
                                            </button>
                                        )}
                                    </div>
                                ) : isSold ? (
                                    <p className="text-sm font-medium text-slate-500">
                                        Vé này đã không còn khả dụng.
                                    </p>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={handleBuyClick}
                                        className="w-full rounded-lg bg-rose-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-700"
                                    >
                                        Mua vé này
                                    </button>
                                )}
                            </div>
                        </div>
                    </aside>
                </div>
            </main>

            <ResalePurchaseConfirmModal
                listing={listing}
                isOpen={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={handlePurchase}
                loading={purchasing}
            />

            <ConfirmModal
                isOpen={cancelOpen}
                onClose={() => setCancelOpen(false)}
                onConfirm={handleCancelListing}
                title="Hủy tin bán vé"
                message="Hủy tin đăng này?"
                description="Vé sẽ được trả về tài khoản của bạn và không còn hiển thị trên sàn bán lại."
                variant="danger"
                confirmText="Hủy tin"
                loading={cancelling}
            />

            <Footer />
        </div>
    );
}
