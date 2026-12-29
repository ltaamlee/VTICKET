import ConfirmModal from "../../../components/common/ConfirmModal";
import { formatVND } from "../constants/resaleConstants";

/**
 * Xác nhận mua vé bán lại trước khi tạo đơn hàng.
 * Dùng chung cho mọi điểm mua trên sàn resale.
 */
export default function ResalePurchaseConfirmModal({
    listing,
    isOpen,
    onClose,
    onConfirm,
    loading = false,
}) {
    if (!listing) return null;

    const ticket = listing.ticket || {};
    const event = ticket.event || {};
    const ticketType = ticket.ticketType || {};
    const seat = ticket.seat;
    const seatLabel = seat
        ? `${seat.rowLabel || ""}${seat.seatNumber || ""}${
              seat.zone?.code || seat.zone?.name ? ` · ${seat.zone.code || seat.zone.name}` : ""
          }`
        : "";

    return (
        <ConfirmModal
            isOpen={isOpen}
            onClose={onClose}
            onConfirm={onConfirm}
            title="Xác nhận mua vé"
            message={`Mua vé này với giá ${formatVND(listing.price)}?`}
            description={
                <div className="space-y-2">
                    <p className="font-semibold text-slate-800">
                        {event.name || "Sự kiện"}
                    </p>
                    <p>
                        {[ticketType.name || "Vé điện tử", seatLabel]
                            .filter(Boolean)
                            .join(" · ")}
                    </p>
                    <p>
                        Vé sẽ được giữ lại cho bạn trong khi thanh toán. Sau khi
                        thanh toán thành công, vé mới được chuyển quyền sở hữu
                        sang tài khoản của bạn kèm mã vé và mã QR mới.
                    </p>
                </div>
            }
            variant="warning"
            confirmText="Mua vé"
            loading={loading}
        />
    );
}
