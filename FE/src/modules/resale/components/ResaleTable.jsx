import { Badge } from "../../../components/common/badge/Badge";
import IconButton from "../../../components/common/button/IconButton";
import { TableStateRow } from "../../../components/common/table/TableState";
import SelectFilter from "../../../components/common/toolbar/SelectFilter";
import { formatResalePrice } from "../constants/resaleConstants";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";

export const RESALE_STATUS_OPTIONS = [
    { value: "AVAILABLE", label: "Đang bán" },
    { value: "SOLD", label: "Đã bán" },
    { value: "CANCELLED", label: "Đã hủy / ẩn" },
];

export const RESALE_STATUS_META = {
    AVAILABLE: { label: "Đang bán", tone: "success" },
    RESERVED: { label: "Đang giữ vé", tone: "warning" },
    SOLD: { label: "Đã bán", tone: "info" },
    CANCELLED: { label: "Đã hủy / ẩn", tone: "rose" },
    EXPIRED: { label: "Đã hết hạn", tone: "neutral" },
};

export function ResaleStatusFilter({ value, onChange, placeholder = "Tất cả trạng thái" }) {
    return (
        <SelectFilter
            value={value}
            onChange={onChange}
            options={RESALE_STATUS_OPTIONS}
            placeholder={placeholder}
            aria-label="Lọc trạng thái tin bán lại"
        />
    );
}

export function formatResaleMoney(value) {
    return formatResalePrice(value || 0);
}

export function getResaleSaleStatus(listing) {
    const status = listing?.status;
    const meta = RESALE_STATUS_META[status] || {
        label: "Không rõ",
        tone: "neutral",
    };

    // Sự kiện/suất diễn đã kết thúc thì tin AVAILABLE cũng không còn hiệu lực.
    const eventEndAt =
        listing?.ticket?.event?.endAt ||
        listing?.ticket?.ticketType?.session?.endAt;
    const eventEnded =
        listing?.eventEnded ||
        Boolean(eventEndAt && new Date(eventEndAt) <= new Date());

    if (eventEnded && status === "AVAILABLE") {
        return {
            label: "Hết hạn",
            tone: "rose",
            caption: "Sự kiện đã kết thúc",
        };
    }

    if (status === "SOLD" || status === "AVAILABLE") {
        return {
            ...meta,
            buyer: listing?.buyer?.profile?.fullName || listing?.buyer?.username || "—",
            caption: status === "SOLD" ? "Giao dịch đã hoàn tất" : "Chưa có người mua",
        };
    }

    return {
        ...meta,
        caption: status === "CANCELLED" ? "Không còn hiển thị trên sàn" : "—",
    };
}

export function ResaleStatusBadge({ status }) {
    const meta = RESALE_STATUS_META[status] || {
        label: "Không rõ",
        tone: "neutral",
    };
    return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export default function ResaleTable({
    listings = [],
    loading = false,
    page = 1,
    pageSize,
    onView,
    renderActions,
    emptyTitle = "Không có tin đăng phù hợp",
    emptyDescription = "Thử đổi bộ lọc hoặc trạng thái.",
}) {
    const defaultPageSize = useDefaultPageSize();
    const size = pageSize ?? defaultPageSize;
    return (
        <div className="table-shell">
            <table className="admin-table w-full min-w-[760px] table-fixed text-left text-sm">
                <thead>
                    <tr>
                        <th className="w-14 px-3 py-4">STT</th>
                        <th className="px-3 py-4">Tin đăng</th>
                        <th className="w-44 px-3 py-4">Người bán</th>
                        <th className="w-32 px-3 py-4">Giá bán lại</th>
                        <th className="w-44 px-3 py-4">Tình trạng</th>
                        <th className="w-28 px-3 py-4 text-center">Thao tác</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {loading ? (
                        <TableStateRow colSpan={6} state="loading" title="Đang tải danh sách tin đăng..." />
                    ) : listings.length === 0 ? (
                        <TableStateRow
                            colSpan={6}
                            state="empty"
                            title={emptyTitle}
                            description={emptyDescription}
                        />
                    ) : (
                        listings.map((listing, index) => {
                            const ticket = listing.ticket || {};
                            const seat = ticket.seat || {};
                            const sale = getResaleSaleStatus(listing);
                            return (
                                <tr key={listing.id} className="hover:bg-gray-50">
                                    <td className="px-3 py-4 text-gray-500">
                                        {(page - 1) * size + index + 1}
                                    </td>
                                    <td className="px-3 py-4">
                                        <p className="truncate font-semibold text-gray-900">
                                            {ticket.event?.name || "—"}
                                        </p>
                                        <p className="mt-1 truncate text-xs text-gray-500">
                                            {ticket.ticketType?.name || "—"}
                                        </p>
                                    </td>
                                    <td className="px-3 py-4">
                                        <p className="truncate font-medium text-gray-900">
                                            {listing.seller?.profile?.fullName ||
                                                listing.seller?.username ||
                                                "—"}
                                        </p>
                                        <p className="mt-1 truncate text-xs text-gray-500">
                                            {listing.seller?.email}
                                        </p>
                                    </td>
                                    <td className="px-3 py-4 font-semibold text-rose-600">
                                        {formatResaleMoney(listing.price)}
                                    </td>
                                    <td className="px-3 py-4">
                                        <Badge tone={sale.tone}>{sale.label}</Badge>
                                        <p className="mt-1 truncate text-xs text-gray-500">
                                            {sale.buyer ? `Người mua: ${sale.buyer}` : sale.caption}
                                        </p>
                                    </td>
                                    <td className="px-3 py-4">
                                        <div className="flex items-center justify-end gap-1.5">
                                            <IconButton
                                                icon="view"
                                                variant="view"
                                                title="Xem chi tiết"
                                                onClick={() => onView(listing.id)}
                                            />
                                            {renderActions?.(listing)}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>
        </div>
    );
}
