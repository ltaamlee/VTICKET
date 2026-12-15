import { useCallback, useEffect, useState } from "react";
import {
    QrCode,
    Copy,
    Check,
    Landmark,
    Clock,
    RefreshCw,
    CircleAlert,
    User,
} from "lucide-react";

import DetailPanel from "../../../components/common/form/DetailPanel";
import { Alert } from "../../../components/common/Arlet";
import Badge from "../../../components/common/badge/Badge";
import { WithdrawStatusBadge } from "./WalletStatCard";
import {
    getWithdrawalDetail,
    reconcileWithdrawal,
} from "../services/walletService";
import {
    formatVnd,
    formatDateTime,
    WITHDRAW_STATUS_META,
    WITHDRAW_ACTIVE_STATUSES,
} from "../constants/walletConstants";

const LEDGER_STATUS_META = {
    PENDING: { label: "Đang giữ", tone: "warning" },
    COMPLETED: { label: "Hoàn tất", tone: "success" },
    REVERSED: { label: "Đã đảo", tone: "neutral" },
    FAILED: { label: "Thất bại", tone: "danger" },
};

// Trạng thái có thể đối soát với provider (đang giữ tiền, có thể treo do timeout).
const RECONCILABLE_STATUSES = ["PENDING", "PROCESSING", "APPROVED"];

function Row({ label, children }) {
    return (
        <div className="flex items-start justify-between gap-4 py-1.5">
            <span className="shrink-0 text-xs text-gray-500">{label}</span>
            <span className="min-w-0 text-right text-sm text-gray-900">{children}</span>
        </div>
    );
}

/**
 * Chi tiết yêu cầu rút tiền (admin - chỉ giám sát):
 *  - Ảnh chụp tài khoản nhận tiền, phân rã số tiền, sổ cái liên quan.
 *  - Mã giao dịch phía provider (payoutReference) để tra soát.
 *  - Đối soát (reconcile) khi yêu cầu treo/timeout.
 *
 * KHÔNG có thao tác chuyển tiền hay đổi trạng thái thủ công ở đây: chi trả do
 * payout adapter thực hiện, admin không được sửa số dư/trạng thái tuỳ tiện.
 */
export default function WithdrawDetailPanel({ requestId, onClose, onChanged }) {
    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState(null);
    const [copied, setCopied] = useState("");
    const [processing, setProcessing] = useState(false);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const res = await getWithdrawalDetail(requestId);
            setDetail(res.data);
        } catch (err) {
            setError(err.message || "Không thể tải chi tiết yêu cầu");
        } finally {
            setLoading(false);
        }
    }, [requestId]);

    useEffect(() => {
        load();
    }, [load]);

    const request = detail?.request;
    const isActive = request && WITHDRAW_ACTIVE_STATUSES.includes(request.status);

    const copy = async (text, key) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(key);
            setTimeout(() => setCopied(""), 1500);
        } catch {
            /* clipboard có thể bị chặn - bỏ qua */
        }
    };

    const handleReconcile = async () => {
        try {
            setProcessing(true);
            setError("");
            setNotice(null);
            const res = await reconcileWithdrawal(requestId);
            const outcome = res.data?.outcome;
            const message =
                outcome === "PAID"
                    ? "Đối soát xong: provider xác nhận đã chi trả."
                    : outcome === "FAILED"
                      ? "Đối soát xong: provider xác nhận chưa chi trả - tiền đã hoàn về ví."
                      : outcome === "already_settled"
                        ? "Yêu cầu đã có kết quả cuối cùng."
                        : "Provider chưa trả kết quả cuối cùng. Vui lòng thử lại sau.";
            setNotice({ variant: outcome === "FAILED" ? "warning" : "success", message });
            await load();
            onChanged?.();
        } catch (err) {
            setError(err.message || "Đối soát thất bại");
        } finally {
            setProcessing(false);
        }
    };

    const renderFooter = () => {
        if (!request) return null;
        return (
            <>
                {isActive && RECONCILABLE_STATUSES.includes(request.status) && (
                    <button
                        type="button"
                        onClick={handleReconcile}
                        disabled={processing}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        <RefreshCw className={`h-4 w-4 ${processing ? "animate-spin" : ""}`} />
                        Đối soát với cổng chi trả
                    </button>
                )}
                <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                    Đóng
                </button>
            </>
        );
    };

    // Cảnh báo: đang treo nhưng chưa có mã provider -> có thể đã timeout khi gửi.
    const isStuck =
        request &&
        request.status === "PROCESSING" &&
        !request.payoutReference;

    return (
        <DetailPanel
            title="Chi tiết yêu cầu rút tiền"
            subtitle={request?.requestCode}
            icon={QrCode}
            size="xl"
            onClose={onClose}
            footer={renderFooter()}
        >
            {loading ? (
                <div className="space-y-3">
                    {[0, 1, 2, 3].map((i) => (
                        <div key={i} className="h-16 animate-pulse rounded-xl bg-gray-100" />
                    ))}
                </div>
            ) : !request ? (
                <Alert variant="error">{error || "Không tìm thấy yêu cầu"}</Alert>
            ) : (
                <div className="space-y-5">
                    {error && (
                        <Alert variant="error" onClose={() => setError("")}>
                            {error}
                        </Alert>
                    )}
                    {notice && (
                        <Alert variant={notice.variant} onClose={() => setNotice(null)}>
                            {notice.message}
                        </Alert>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                        <WithdrawStatusBadge
                            status={request.status}
                            meta={WITHDRAW_STATUS_META}
                        />
                        <span className="text-xs text-gray-500">
                            Tạo lúc {formatDateTime(request.createdAt)}
                        </span>
                    </div>

                    {isStuck && (
                        <Alert variant="warning">
                            Yêu cầu đang chờ đối soát: lần gọi cổng chi trả trước có thể đã
                            timeout. Không hoàn tiền tự động để tránh chi trả hai lần - hãy
                            đối soát với provider trước.
                        </Alert>
                    )}

                    {/* Số tiền */}
                    <section className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                        <div className="flex items-end justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                                Số tiền chi trả
                            </span>
                            <span className="text-2xl font-bold text-emerald-600">
                                {formatVnd(request.netAmount ?? request.amount)}
                            </span>
                        </div>
                        <div className="mt-3 space-y-1 border-t border-gray-200 pt-2">
                            <Row label="Số tiền yêu cầu">{formatVnd(request.amount)}</Row>
                            <Row label="Phí rút">
                                {request.fee ? `-${formatVnd(request.fee)}` : "Miễn phí"}
                            </Row>
                            <Row label="Thực nhận">
                                <span className="font-semibold">
                                    {formatVnd(request.netAmount ?? request.amount)}
                                </span>
                            </Row>
                        </div>
                    </section>

                    {/* Người yêu cầu */}
                    <section className="rounded-xl border border-gray-200 p-4">
                        <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-900">
                            <User className="h-4 w-4 text-gray-500" />
                            Người yêu cầu
                        </h4>
                        <div className="space-y-1">
                            <Row label="Họ tên">
                                {request.user?.profile?.fullName || "—"}
                            </Row>
                            <Row label="Email">{request.user?.email || "—"}</Row>
                            <Row label="Vai trò">
                                {request.user?.role?.roleName ? (
                                    <Badge tone="neutral" size="xs">
                                        {request.user.role.roleName}
                                    </Badge>
                                ) : (
                                    "—"
                                )}
                            </Row>
                        </div>
                    </section>

                    {/* Tài khoản nhận tiền (ảnh chụp) */}
                    <section className="rounded-xl border border-gray-200 p-4">
                        <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-900">
                            <Landmark className="h-4 w-4 text-gray-500" />
                            Tài khoản nhận tiền
                            <span className="text-[10px] font-medium text-gray-400">
                                (ảnh chụp lúc tạo)
                            </span>
                        </h4>
                        <div className="space-y-1">
                            <Row label="Mã ngân hàng">
                                {request.bankCode || "—"} · BIN {request.bankBin || "—"}
                            </Row>
                            <Row label="Ngân hàng">{request.bankName}</Row>
                            <Row label="Số tài khoản">
                                <span className="font-mono">{request.bankAccountNumber}</span>
                            </Row>
                            <Row label="Chủ tài khoản">{request.bankAccountName}</Row>
                        </div>
                    </section>

                    {/* Xử lý / payout */}
                    <section className="rounded-xl border border-gray-200 p-4">
                        <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-900">
                            <Clock className="h-4 w-4 text-gray-500" />
                            Chi trả
                        </h4>
                        <div className="space-y-1">
                            <Row label="Cổng chi trả">{request.payoutProvider || "—"}</Row>
                            <Row label="Mã giao dịch provider">
                                {request.payoutReference ? (
                                    <button
                                        type="button"
                                        onClick={() => copy(request.payoutReference, "payout")}
                                        className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-2 py-0.5 font-mono text-xs hover:bg-gray-200"
                                    >
                                        {request.payoutReference}
                                        {copied === "payout" ? (
                                            <Check className="h-3 w-3 text-emerald-600" />
                                        ) : (
                                            <Copy className="h-3 w-3 text-gray-500" />
                                        )}
                                    </button>
                                ) : (
                                    "—"
                                )}
                            </Row>
                            <Row label="Số lần gọi">{request.payoutAttempts ?? 0}</Row>
                            <Row label="Kết thúc lúc">{formatDateTime(request.processedAt)}</Row>
                            <Row label="Hoàn tiền giữ lúc">
                                {formatDateTime(request.releasedAt)}
                            </Row>
                            {request.failureReason && (
                                <Row label="Lý do thất bại">
                                    <span className="inline-flex items-center gap-1 text-rose-600">
                                        <CircleAlert className="h-3.5 w-3.5" />
                                        {request.failureReason}
                                    </span>
                                </Row>
                            )}
                            {request.note && <Row label="Ghi chú">{request.note}</Row>}
                        </div>
                    </section>

                    {/* Sổ cái */}
                    {detail.ledger?.length > 0 && (
                        <section className="rounded-xl border border-gray-200 p-4">
                            <h4 className="mb-3 text-sm font-semibold text-gray-900">
                                Sổ cái liên quan
                            </h4>
                            <ol className="space-y-3">
                                {detail.ledger.map((entry) => (
                                    <li key={entry.id} className="flex gap-3">
                                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gray-300" />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-xs font-semibold text-gray-700">
                                                    {entry.type}
                                                </span>
                                                <Badge
                                                    size="xs"
                                                    tone={
                                                        LEDGER_STATUS_META[entry.status]?.tone ||
                                                        "neutral"
                                                    }
                                                >
                                                    {LEDGER_STATUS_META[entry.status]?.label ||
                                                        entry.status}
                                                </Badge>
                                                <span className="text-xs text-gray-400">
                                                    {formatDateTime(entry.createdAt)}
                                                </span>
                                            </div>
                                            <p className="text-xs text-gray-600">
                                                {entry.description}
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </section>
                    )}
                </div>
            )}
        </DetailPanel>
    );
}
