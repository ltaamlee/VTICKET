import { ArrowDownLeft, ArrowUpRight, Receipt } from "lucide-react";

import DetailPanel from "../../../components/common/form/DetailPanel";
import Badge from "../../../components/common/badge/Badge";
import {
    formatVnd,
    formatDateTime,
    WALLET_TX_LABELS,
} from "../constants/walletConstants";

const TX_STATUS_META = {
    PENDING: { label: "Đang xử lý", tone: "warning" },
    COMPLETED: { label: "Hoàn tất", tone: "success" },
    REVERSED: { label: "Đã đảo", tone: "neutral" },
};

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
 */
export default function TransactionDetailModal({ transaction, onClose }) {
    if (!transaction) return null;

    const positive = transaction.amount > 0;
    const statusMeta =
        TX_STATUS_META[transaction.status] || {
            label: transaction.status || "—",
            tone: "neutral",
        };

    return (
        <DetailPanel
            icon={Receipt}
            title="Chi tiết giao dịch"
            subtitle={WALLET_TX_LABELS[transaction.type] || transaction.type}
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

                {/* Thông tin chi tiết */}
                <div className="rounded-xl border border-gray-100 px-4">
                    <InfoRow label="Loại giao dịch">
                        {WALLET_TX_LABELS[transaction.type] || transaction.type}
                    </InfoRow>
                    <InfoRow label="Mã giao dịch" mono>
                        {transaction.id}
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
                    <InfoRow label="Nguồn phát sinh">
                        {transaction.referenceType
                            ? `${transaction.referenceType}${
                                  transaction.referenceId
                                      ? ` · ${transaction.referenceId}`
                                      : ""
                              }`
                            : "—"}
                    </InfoRow>
                    <InfoRow label="Mã đối soát" mono>
                        {transaction.idempotencyKey || "—"}
                    </InfoRow>
                    <InfoRow label="Thời gian">
                        {formatDateTime(transaction.createdAt)}
                    </InfoRow>
                </div>
            </div>
        </DetailPanel>
    );
}
