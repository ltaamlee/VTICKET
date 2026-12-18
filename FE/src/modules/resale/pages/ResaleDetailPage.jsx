import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import Header from "../../../layout/Header";
import Footer from "../../../layout/Footer";
import ConfirmModal from "../../../components/common/ConfirmModal";
import { Alert } from "../../../components/common/Arlet";
import {
    getResaleListing,
    purchaseResaleListing,
} from "../services/resaleService";
import {
    getResaleStatus,
    getResaleEventDate,
    formatResalePrice,
} from "../constants/resaleConstants";
import { useAuth } from "../../../contexts/AuthContext";

function formatDateTime(value) {
    if (!value) return "—";
    return new Date(value).toLocaleString("vi-VN");
}

function InfoLine({ label, value, mono = false }) {
    return (
        <div className="flex items-start justify-between gap-4 text-sm">
            <span className="shrink-0 text-slate-500">{label}</span>
            <span
                className={`min-w-0 break-words text-right font-medium text-slate-900 ${
                    mono ? "font-mono" : ""
                }`}
            >
                {value || "—"}
            </span>
        </div>
    );
}

export default function ResaleDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isAuthenticated, user } = useAuth();

    const [listing, setListing] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [confirmOpen, setConfirmOpen] = useState(false);
    const [purchasing, setPurchasing] = useState(false);
    const [purchaseError, setPurchaseError] = useState("");

    useEffect(() => {
        let cancelled = false;

        async function fetchListing() {
            setLoading(true);
            setError("");

            try {
                const res = await getResaleListing(id);

                if (!cancelled) setListing(res.data);
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || "Không thể tải thông tin vé bán lại");
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        fetchListing();

        return () => {
            cancelled = true;
        };
    }, [id]);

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
            setPurchaseError(
                err.message || "Không thể mua vé. Vui lòng thử lại."
            );
        } finally {
            setPurchasing(false);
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
                    <Alert variant="error">
                        {error || "Không tìm thấy tin bán vé"}
                    </Alert>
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
    const status = getResaleStatus(listing.status);
    const eventDate = getResaleEventDate(listing);

    const sellerName =
        listing.seller?.profile?.fullName ||
        listing.seller?.username ||
        "Người dùng VTicket";

    const isSold = listing.status !== "AVAILABLE";
    const isOwnListing = user?.id && listing.sellerId === user.id;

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

                <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
                    {/* Cột trái: thông tin vé */}
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                        {event.thumbnailUrl && (
                            <div className="h-56 w-full overflow-hidden sm:h-64">
                                <img
                                    src={event.thumbnailUrl}
                                    alt={event.name || "Sự kiện"}
                                    className="h-full w-full object-cover"
                                />
                            </div>
                        )}

                        <div className="p-6 sm:p-8">
                            <p className="text-xs font-semibold uppercase tracking-wide text-rose-500">
                                Vé bán lại
                            </p>

                            <h1 className="mt-1.5 text-xl font-semibold leading-snug text-slate-900 sm:text-2xl">
                                {event.name || "Sự kiện"}
                            </h1>

                            <p className="mt-1 text-sm text-slate-500">
                                Trạng thái:{" "}
                                <span className="font-medium text-slate-900">
                                    {status.label}
                                </span>
                            </p>

                            <section className="mt-6">
                                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-900">
                                    Thông tin vé
                                </h2>

                                <div className="mt-3 space-y-3 border-y border-slate-200 py-4">
                                    <InfoLine
                                        label="Loại vé"
                                        value={ticketType.name || "Vé điện tử"}
                                    />
                                    <InfoLine
                                        label="Thời gian"
                                        value={formatDateTime(
                                            ticketType.session?.startAt
                                        )}
                                    />
                                    <InfoLine
                                        label="Địa điểm"
                                        value={event.location}
                                    />
                                    {seat && (
                                        <InfoLine
                                            label="Ghế"
                                            value={`${seat.rowLabel}${seat.seatNumber}${
                                                seat.zone?.name
                                                    ? ` · ${seat.zone.name}`
                                                    : ""
                                            }`}
                                        />
                                    )}
                                    {ticket.ticketCode && (
                                        <InfoLine
                                            label="Mã vé"
                                            value={ticket.ticketCode}
                                            mono
                                        />
                                    )}
                                </div>
                            </section>

                            <section className="mt-6">
                                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-900">
                                    Thông tin giao dịch
                                </h2>

                                <div className="mt-3 space-y-3 border-y border-slate-200 py-4">
                                    <InfoLine
                                        label="Người đăng bán"
                                        value={sellerName}
                                    />
                                    <InfoLine
                                        label="Thời điểm đăng bán"
                                        value={
                                            listing.createdAt
                                                ? formatDateTime(listing.createdAt)
                                                : "—"
                                        }
                                    />
                                    {eventDate && (
                                        <InfoLine
                                            label="Thời gian sự kiện"
                                            value={formatDateTime(eventDate)}
                                        />
                                    )}
                                </div>
                            </section>
                        </div>
                    </div>

                    {/* Cột phải: giá & thao tác */}
                    <aside className="lg:sticky lg:top-24 lg:self-start">
                        <div className="rounded-xl border border-slate-200 bg-white p-6">
                            <p className="text-sm text-slate-500">Giá bán lại</p>
                            <p className="mt-1 text-3xl font-bold tracking-tight text-rose-600">
                                {formatResalePrice(listing.price)}
                            </p>

                            {ticketType.price > 0 && (
                                <p className="mt-1.5 text-xs text-slate-500">
                                    Giá vé gốc:{" "}
                                    <span className="font-medium text-slate-900">
                                        {formatResalePrice(ticketType.price)}
                                    </span>
                                </p>
                            )}

                            <div className="mt-5 border-t border-slate-200 pt-5">
                                {purchaseError && (
                                    <Alert
                                        variant="error"
                                        className="mb-3 px-3 py-2 text-xs"
                                    >
                                        {purchaseError}
                                    </Alert>
                                )}

                                {isOwnListing ? (
                                    <p className="text-sm text-slate-500">
                                        Đây là tin bán của chính bạn.
                                    </p>
                                ) : isSold ? (
                                    <p className="text-sm font-medium text-slate-500">
                                        Vé này đã không còn khả dụng.
                                    </p>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={handleBuyClick}
                                        className="w-full rounded-md bg-rose-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-700"
                                    >
                                        Mua vé này
                                    </button>
                                )}

                                <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                                    Vé được giữ lại cho bạn trong thời gian
                                    thanh toán. Mã vé và QR mới được tạo khi
                                    thanh toán thành công.
                                </p>
                            </div>
                        </div>
                    </aside>
                </div>
            </main>

            <ConfirmModal
                isOpen={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={handlePurchase}
                title="Xác nhận mua vé"
                message={`Mua vé với giá ${formatResalePrice(listing.price)}?`}
                description={
                    <div className="space-y-2">
                        <p>
                            Vé sẽ được giữ lại cho bạn trong khi thanh toán.
                            Sau khi thanh toán thành công, vé mới được chuyển
                            quyền sở hữu sang tài khoản của bạn kèm mã vé và
                            mã QR mới.
                        </p>
                        {purchaseError && (
                            <p className="font-semibold text-red-600">
                                {purchaseError}
                            </p>
                        )}
                    </div>
                }
                variant="warning"
                confirmText="Mua vé"
                loading={purchasing}
            />

            <Footer />
        </div>
    );
}
