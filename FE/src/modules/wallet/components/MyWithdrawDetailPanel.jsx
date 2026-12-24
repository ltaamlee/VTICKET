import { useCallback, useEffect, useState } from "react";
import { Banknote, FileText, Landmark, XCircle } from "lucide-react";

import DetailPanel from "../../../components/common/form/DetailPanel";
import { Alert } from "../../../components/common/Arlet";
import { DetailField, DetailSection } from "../../../components/common/detail/DetailSection";
import ConfirmModal from "../../../components/common/ConfirmModal";
import { WithdrawStatusBadge } from "./WalletStatCard";
import {
    cancelWithdrawal,
    getMyWithdrawalDetail,
} from "../services/walletService";
import {
    formatVnd,
    formatDateTime,
    WITHDRAW_STATUS_META,
    WITHDRAW_ACTIVE_STATUSES,
} from "../constants/walletConstants";

/**
 * Chi tiết yêu cầu rút tiền của chính người dùng (chỉ đọc + huỷ yêu cầu còn hiệu lực).
 * Dùng GET /wallet/withdrawals/:id - dữ liệu đã được BE ẩn các trường nội bộ.
 */
export default function MyWithdrawDetailPanel({ requestId, onClose, onChanged }) {
    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [processing, setProcessing] = useState(false);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const res = await getMyWithdrawalDetail(requestId);
            setDetail(res.data);
        } catch (err) {
            setError(err.message || "Không thể tải chi tiết yêu cầu rút tiền");
        } finally {
            setLoading(false);
        }
    }, [requestId]);

    useEffect(() => {
        load();
    }, [load]);

    const request = detail?.request || detail;
    const canCancel = request && WITHDRAW_ACTIVE_STATUSES.includes(request.status);

    const handleCancel = async () => {
        try {
            setProcessing(true);
            setError("");
            await cancelWithdrawal(requestId);
            setConfirmOpen(false);
            setNotice({ variant: "success", message: "Đã huỷ yêu cầu và hoàn tiền về ví." });
            await load();
            onChanged?.();
        } catch (err) {
            setError(err.message || "Không thể huỷ yêu cầu rút tiền");
            setConfirmOpen(false);
        } finally {
            setProcessing(false);
        }
    };

    return (
        <>
            <DetailPanel
                title="Chi tiết yêu cầu rút tiền"
                icon={Banknote}
                size="lg"
                onClose={onClose}
                footer={
                    <>
                        {canCancel && (
                            <button
                                type="button"
                                onClick={() => setConfirmOpen(true)}
                                disabled={processing}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                            >
                                <XCircle className="h-4 w-4" />
                                Huỷ yêu cầu
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                        >
                            Đóng
                        </button>
                    </>
                }
            >
                {loading ? (
                    <div className="space-y-3">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="h-20 animate-pulse rounded-xl bg-gray-100" />
                        ))}
                    </div>
                ) : !request ? (
                    <Alert variant="error">{error || "Không tìm thấy yêu cầu rút tiền"}</Alert>
                ) : (
                    <div className="space-y-4">
                        {error && <Alert variant="error">{error}</Alert>}
                        {notice && <Alert variant="success">{notice.message}</Alert>}

                        <DetailSection icon={FileText} title="Thông tin yêu cầu">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div className="min-w-0">
                                    <p className="text-[11px] font-medium uppercase tracking-wide text-gray-900">
                                        Số tiền yêu cầu
                                    </p>
                                    <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-700">
                                        {formatVnd(request.amount)}
                                    </p>
                                    {request.fee > 0 && (
                                        <p className="mt-1 text-xs text-gray-500">
                                            Phí {formatVnd(request.fee)} · thực nhận{" "}
                                            {formatVnd(request.netAmount ?? request.amount)}
                                        </p>
                                    )}
                                </div>
                                <div className="flex flex-col items-start gap-1.5 sm:items-end">
                                    <WithdrawStatusBadge
                                        status={request.status}
                                        meta={WITHDRAW_STATUS_META}
                                    />
                                    <span className="text-xs text-gray-500">
                                        {formatDateTime(request.createdAt)}
                                    </span>
                                </div>
                            </div>
                            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <DetailField label="Mã yêu cầu" mono>
                                    {request.requestCode}
                                </DetailField>
                                <DetailField label="Trạng thái">
                                    <WithdrawStatusBadge
                                        status={request.status}
                                        meta={WITHDRAW_STATUS_META}
                                    />
                                </DetailField>
                                <DetailField label="Ghi chú" className="sm:col-span-2">
                                    {request.note || "—"}
                                </DetailField>
                                {request.failureReason && (
                                    <DetailField label="Lý do thất bại" className="sm:col-span-2">
                                        <span className="text-red-600">{request.failureReason}</span>
                                    </DetailField>
                                )}
                            </dl>
                        </DetailSection>

                        <DetailSection icon={Landmark} title="Tài khoản nhận tiền">
                            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <DetailField label="Ngân hàng">
                                    {request.bankName || "—"}
                                    {request.bankCode && (
                                        <span className="ml-1 text-xs text-gray-400">
                                            ({request.bankCode})
                                        </span>
                                    )}
                                </DetailField>
                                <DetailField label="Số tài khoản" mono>
                                    {request.bankAccountNumberMasked || request.bankAccountNumber || "—"}
                                </DetailField>
                                <DetailField label="Chủ tài khoản" className="sm:col-span-2">
                                    {request.bankAccountName || "—"}
                                </DetailField>
                            </dl>
                        </DetailSection>
                    </div>
                )}
            </DetailPanel>

            <ConfirmModal
                isOpen={confirmOpen}
                onClose={() => !processing && setConfirmOpen(false)}
                onConfirm={handleCancel}
                title="Huỷ yêu cầu rút tiền"
                message={`Huỷ yêu cầu ${request?.requestCode || ""}?`}
                description={`${formatVnd(request?.amount)} đang được giữ sẽ được hoàn lại đầy đủ vào ví.`}
                variant="danger"
                confirmText="Huỷ & hoàn tiền"
                loading={processing}
            />
        </>
    );
}
