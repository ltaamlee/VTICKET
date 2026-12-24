import { ArrowDownLeft, ArrowUpRight, Receipt } from "lucide-react";

import DetailPanel from "../../../components/common/form/DetailPanel";
import Badge from "../../../components/common/badge/Badge";
import {
    formatVnd,
    formatDateTime,
    WALLET_TX_LABELS,
    WALLET_TX_STATUS_META,
} from "../constants/walletConstants";

const TX_STATUS_META = WALLET_TX_STATUS_META;

function InfoRow({ label, children, mono = false }) {
    return (
        <div className="flex flex-col gap-0.5 border-b border-gray-100 py-2.5 last:border-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
            <span className="shrink-0 text-xs text-gray-500">{label}</span>
            <span
                className={`min-w-0 break-all text-right text-sm font-medium text-gray-800 ${
                    mono ? "font-mono text-xs" : ""
                }`}
            >
                {children ?? "—"}
            </span>
        </div>
    );
}

/**
 * Modal xem chi tiết một giao dịch ví.
 * Mỗi thông tin chỉ hiển thị một lần: nguồn doanh thu nằm ở khối "Liên quan",
 * bảng dưới chỉ giữ thông tin giao dịch.
 */
export default function TransactionDetailModal({ transaction, onClose }) {
    if (!transaction) return null;

    const positive = transaction.amount > 0;
    const statusMeta =
        TX_STATUS_META[transaction.status] || {
            label: "Không xác định",
            tone: "neutral",
        };
    const isEventRevenue = transaction.type === "EVENT_REVENUE";
    const eventName = transaction.eventName || null;
    const orderCode = transaction.orderCode || null;
    const hasRelated = Boolean(eventName || orderCode);

    return (
        <DetailPanel
            icon={Receipt}
            title="Chi tiết giao dịch"
            onClose={onClose}
            footer={
                <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                    Đóng
                </button>
            }
        >
            <div className="space-y-4 text-sm">
                {/* Số tiền */}
                <div
                    className={`flex items-center gap-3 rounded-xl p-4 ${
                        positive ? "bg-emerald-50" : "bg-red-50"
                    }`}
                >
                    <div
                        className={`flex h-11 w-11 items-center justify-center rounded-full ${
                            positive
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-red-100 text-red-600"
                        }`}
                    >
                        {positive ? (
                            <ArrowDownLeft size={22} />
                        ) : (
                            <ArrowUpRight size={22} />
                        )}
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs text-gray-500">
                            {positive ? "Tiền vào ví" : "Tiền ra khỏi ví"}
                        </p>
                        <p
                            className={`text-xl font-bold ${
                                positive ? "text-emerald-700" : "text-red-600"
                            }`}
                        >
                            {positive ? "+" : ""}
                            {formatVnd(transaction.amount)}
                        </p>
                    </div>
                    <Badge tone={statusMeta.tone} className="ml-auto shrink-0">
                        {statusMeta.label}
                    </Badge>
                </div>

                {/* Thông tin liên quan — chỉ hiện khi có dữ liệu, mỗi thông tin một lần */}
                {hasRelated && (
                    <div className="rounded-xl border border-gray-100 px-4">
                        {eventName && (
                            <InfoRow label={isEventRevenue ? "Sự kiện" : "Liên quan"}>
                                {eventName}
                            </InfoRow>
                        )}
                        {orderCode && (
                            <InfoRow label="Mã đơn hàng" mono>
                                {orderCode}
                            </InfoRow>
                        )}
                    </div>
                )}

                {/* Thông tin giao dịch */}
                <div className="rounded-xl border border-gray-100 px-4">
                    <InfoRow label="Loại giao dịch">
                        {WALLET_TX_LABELS[transaction.type] || "Giao dịch khác"}
                    </InfoRow>
                    <InfoRow label="Số dư sau giao dịch">
                        {transaction.balanceAfter !== null &&
                        transaction.balanceAfter !== undefined
                            ? formatVnd(transaction.balanceAfter)
                            : "—"}
                    </InfoRow>
                    <InfoRow label="Nội dung">
                        {transaction.description || "—"}
                    </InfoRow>
                    <InfoRow label="Thời gian">
                        {formatDateTime(transaction.createdAt)}
                    </InfoRow>
                    <InfoRow label="Mã giao dịch" mono>
                        {transaction.id}
                    </InfoRow>
                </div>
            </div>
        </DetailPanel>
    );
}
