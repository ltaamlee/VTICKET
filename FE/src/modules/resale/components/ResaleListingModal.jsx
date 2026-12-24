import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Ticket } from "lucide-react";

import Modal from "../../../components/common/Modal";
import ResalePurchaseConfirmModal from "./ResalePurchaseConfirmModal";
import { useAuth } from "../../../contexts/AuthContext";
import { formatResaleDateTime, formatResalePrice, getResaleQuantity, getResaleStatus } from "../constants/resaleConstants";
import { getResaleListing, purchaseResaleListing } from "../services/resaleService";
import { useAlert } from "../../../contexts/AlertContext";

export default function ResaleListingModal({ listing, onClose }) {
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const { notifyError } = useAlert();
    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [purchasing, setPurchasing] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);

    useEffect(() => {
        let mounted = true;
        setLoading(true);
        setError("");
        getResaleListing(listing.id)
            .then((res) => {
                if (mounted) setDetail(res.data);
            })
            .catch((err) => {
                if (mounted) setError(err?.message || "Không thể tải thông tin vé");
            })
            .finally(() => {
                if (mounted) setLoading(false);
            });
        return () => {
            mounted = false;
        };
    }, [listing.id]);

    const handleBuyClick = () => {
        if (!isAuthenticated) {
            navigate("/login", { state: { from: `/resales/${listing.id}` } });
            return;
        }
        setError("");
        setConfirmOpen(true);
    };

    const handleBuy = async () => {
        setPurchasing(true);
        try {
            const res = await purchaseResaleListing(listing.id);
            const orderId = res?.data?.id;
            if (!orderId) throw new Error("Không tạo được đơn mua vé bán lại");
            navigate(`/resales/orders/${encodeURIComponent(orderId)}`);
        } catch (err) {
            notifyError(err?.message || "Không thể mua vé. Vui lòng thử lại.");
        } finally {
            setPurchasing(false);
            setConfirmOpen(false);
        }
    };

    const ticket = detail?.ticket || listing.ticket || {};
    const ticketType = ticket.ticketType || {};
    const event = ticket.event || {};

    return (
        <>
            <Modal
                isOpen
                onClose={onClose}
                title={event.name || "Chi tiết vé bán lại"}
                icon={Ticket}
                size="lg"
            footer={
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs text-slate-500">Giá bán lại</p>
                        <p className="text-xl font-black text-rose-600">
                            {formatResalePrice(listing.price)}
                        </p>
                    </div>
                    <button
                        type="button"
                        disabled={purchasing || listing.status !== "AVAILABLE"}
                        onClick={handleBuyClick}
                        className="rounded-lg bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {listing.status === "AVAILABLE" ? "Mua ngay" : "Không khả dụng"}
                    </button>
                </div>
            }
        >
            {loading ? (
                <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
            ) : error ? (
                <p className="text-sm font-medium text-rose-600">{error}</p>
            ) : (
                <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                    <div>
                        <p className="text-xs text-slate-400">Hạng vé</p>
                        <p className="mt-1 text-sm font-semibold text-slate-900">
                            {ticketType.name || "Vé điện tử"}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-400">Số lượng</p>
                        <p className="mt-1 text-sm font-semibold text-slate-900">{getResaleQuantity(listing)} vé</p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-400">Suất diễn</p>
                        <p className="mt-1 text-sm font-semibold text-slate-900">
                            {formatResaleDateTime(ticketType.session?.startAt)}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-400">Địa điểm</p>
                        <p className="mt-1 text-sm font-semibold text-slate-900">
                            {event.location || "—"}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-400">Trạng thái</p>
                        <p className="mt-1 text-sm font-semibold text-slate-900">
                            {getResaleStatus(detail?.status || listing.status).label}
                        </p>
                    </div>
                </div>
            )}
        </Modal>

        <ResalePurchaseConfirmModal
            listing={{ ...listing, ...detail }}
            isOpen={confirmOpen}
            onClose={() => setConfirmOpen(false)}
            onConfirm={handleBuy}
            loading={purchasing}
        />
        </>
    );
}