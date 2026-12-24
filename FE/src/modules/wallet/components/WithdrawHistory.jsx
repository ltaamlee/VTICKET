import { useCallback, useEffect, useState } from "react";
import { Eye, XCircle } from "lucide-react";

import ConfirmModal from "../../../components/common/ConfirmModal";
import Pagination from "../../../components/common/Pagination";
import { TableState } from "../../../components/common/table/TableState";
import { Alert } from "../../../components/common/Arlet";
import { WithdrawStatusBadge } from "./WalletStatCard";
import MyWithdrawDetailPanel from "./MyWithdrawDetailPanel";
import { listMyWithdrawals, cancelWithdrawal } from "../services/walletService";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";
import {
    formatVnd,
    formatDateTime,
    WITHDRAW_STATUS_META,
    WITHDRAW_ACTIVE_STATUSES,
} from "../constants/walletConstants";

export default function WithdrawHistory({ refreshKey = 0 }) {
    const pageSize = useDefaultPageSize();
    const [requests, setRequests] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [notice, setNotice] = useState(null);
    const [cancelTarget, setCancelTarget] = useState(null);
    const [detailId, setDetailId] = useState(null);
    const [processing, setProcessing] = useState(false);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            const res = await listMyWithdrawals({ page, pageSize });
            setRequests(res.data?.requests || []);
            setPagination(res.data?.pagination || null);
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Không thể tải lịch sử rút tiền" });
        } finally {
            setLoading(false);
        }
    }, [page, pageSize]);

    useEffect(() => {
        load();
    }, [load, refreshKey]);

    const handleCancel = async () => {
        if (!cancelTarget) return;
        try {
            setProcessing(true);
            await cancelWithdrawal(cancelTarget.id);
            setNotice({ variant: "success", message: "Đã huỷ yêu cầu và hoàn tiền về ví" });
            setCancelTarget(null);
            setDetailId(null);
            await load();
            window.dispatchEvent(new CustomEvent("wallet:refresh"));
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Không thể huỷ yêu cầu" });
        } finally {
            setProcessing(false);
        }
    };

    const handleDetailChanged = () => {
        load();
        window.dispatchEvent(new CustomEvent("wallet:refresh"));
    };

    return (
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                <h2 className="text-sm font-bold text-gray-900">Yêu cầu rút tiền</h2>
                {pagination && (
                    <span className="text-xs text-gray-500">
                        {pagination.totalItems} yêu cầu
                    </span>
                )}
            </div>

            {notice && (
                <div className="px-5 pt-4">
                    <Alert variant={notice.variant} onClose={() => setNotice(null)}>
                        {notice.message}
                    </Alert>
                </div>
            )}

            {loading ? (
                <TableState
                    state="loading"
                    title="Đang tải yêu cầu rút tiền..."
                />
            ) : requests.length === 0 ? (
                <TableState
                    state="empty"
                    title="Chưa có yêu cầu rút tiền nào"
                    description="Yêu cầu rút tiền của bạn sẽ xuất hiện tại đây."
                />
            ) : (
                <ul className="divide-y divide-gray-100">
                    {requests.map((request) => {
                        const canCancel = WITHDRAW_ACTIVE_STATUSES.includes(request.status);
                        return (
                            <li
                                key={request.id}
                                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-mono text-xs text-gray-500">
                                            {request.requestCode}
                                        </span>
                                        <WithdrawStatusBadge
                                            status={request.status}
                                            meta={WITHDRAW_STATUS_META}
                                        />
                                    </div>
                                    <p className="mt-1 truncate text-sm font-semibold text-gray-900">
                                        {formatVnd(request.amount)}
                                        {request.fee > 0 && (
                                            <span className="ml-1.5 text-xs font-normal text-gray-500">
                                                (phí {formatVnd(request.fee)} · nhận{" "}
                                                {formatVnd(request.netAmount ?? request.amount)})
                                            </span>
                                        )}
                                    </p>
                                    <p className="truncate text-xs text-gray-500">
                                        {request.bankName} · {request.bankAccountNumber} ·{" "}
                                        {request.bankAccountName}
                                    </p>
                                    <p className="text-xs text-gray-400">
                                        {formatDateTime(request.createdAt)}
                                        {request.note ? ` · ${request.note}` : ""}
                                    </p>
                                </div>

                                <div className="flex shrink-0 items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setDetailId(request.id)}
                                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                                    >
                                        <Eye className="h-3.5 w-3.5" />
                                        Chi tiết
                                    </button>
                                    {canCancel && (
                                        <button
                                            type="button"
                                            onClick={() => setCancelTarget(request)}
                                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                                        >
                                            <XCircle className="h-3.5 w-3.5" />
                                            Huỷ
                                        </button>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}

            {pagination && pagination.totalPages > 1 && (
                <Pagination
                    page={page}
                    totalPages={pagination.totalPages}
                    onPageChange={setPage}
                />
            )}

            {detailId && (
                <MyWithdrawDetailPanel
                    requestId={detailId}
                    onClose={() => setDetailId(null)}
                    onChanged={handleDetailChanged}
                />
            )}

            <ConfirmModal
                isOpen={Boolean(cancelTarget)}
                onClose={() => setCancelTarget(null)}
                onConfirm={handleCancel}
                title="Huỷ yêu cầu rút tiền"
                message="Huỷ yêu cầu rút tiền này?"
                description={
                    cancelTarget
                        ? `${cancelTarget.requestCode} · ${formatVnd(cancelTarget.amount)}. Tiền đang giữ sẽ được hoàn lại đầy đủ vào ví.`
                        : ""
                }
                variant="danger"
                confirmText="Huỷ & hoàn tiền"
                loading={processing}
            />
        </section>
    );
}
