import { useCallback, useEffect, useState } from "react";
import {
    Banknote,
    FileText,
    UserRound,
    Landmark,
    Copy,
    Check,
    RefreshCw,
    CheckCircle2,
    XCircle,
} from "lucide-react";

import DetailPanel from "../../../components/common/form/DetailPanel";
import { Alert } from "../../../components/common/Arlet";
import Badge from "../../../components/common/badge/Badge";
import Button from "../../../components/common/button/Button";
import ConfirmModal from "../../../components/common/ConfirmModal";
import { WithdrawStatusBadge } from "./WalletStatCard";
import {
    getWithdrawalDetail,
    approveWithdrawal,
    rejectWithdrawal,
    reconcileWithdrawal,
} from "../services/walletService";
import {
    formatVnd,
    formatDateTime,
    WITHDRAW_STATUS_META,
    WITHDRAW_ACTIVE_STATUSES,
} from "../constants/walletConstants";

// Trạng thái đã gửi chi trả, có thể treo do timeout -> cho phép đối soát.
const RECONCILABLE_STATUSES = ["PROCESSING", "APPROVED"];

function Section({ icon: Icon, title, caption, children }) {
    return (
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-2.5 sm:px-5">
                {Icon && <Icon className="h-4 w-4 shrink-0 text-gray-400" />}
                <h4 className="text-sm font-semibold text-gray-900">{title}</h4>
                {caption && (
                    <span className="text-[10px] font-medium text-gray-400">
                        {caption}
                    </span>
                )}
            </div>
            <div className="px-4 py-4 sm:px-5">{children}</div>
        </section>
    );
}

function Field({ label, className = "", children }) {
    return (
        <div className={`min-w-0 ${className}`}>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                {label}
            </dt>
            <dd className="mt-0.5 min-w-0 break-words text-sm text-gray-900">
                {children}
            </dd>
        </div>
    );
}

/**
 * Chi tiết yêu cầu rút tiền (admin - giám sát & đối soát).
 *
 * Bố cục gọn theo 3 khu vực: thông tin yêu cầu, người nhận và tài khoản ngân hàng
 * (ảnh chụp). Sổ cái giao dịch xem riêng ở trang Ví & giao dịch. Thao tác duyệt /
 * từ chối / đối soát chỉ hiện theo trạng thái thực tế; không sửa số dư hay trạng thái tay.
 */
export default function WithdrawDetailPanel({ requestId, onClose, onChanged }) {
    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState(null);
    const [copied, setCopied] = useState("");
    const [processing, setProcessing] = useState(false);
    const [approveOpen, setApproveOpen] = useState(false);
    const [rejectOpen, setRejectOpen] = useState(false);
    const [rejectReason, setRejectReason] = useState("");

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
            await navigator.clipboard.writeText(String(text));
            setCopied(key);
            setTimeout(() => setCopied(""), 1500);
        } catch {
            /* clipboard có thể bị chặn - bỏ qua */
        }
    };

    const renderCopy = (value, key) =>
        value ? (
            <button
                type="button"
                onClick={() => copy(value, key)}
                title="Sao chép"
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
            >
                {copied === key ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                    <Copy className="h-3.5 w-3.5" />
                )}
            </button>
        ) : null;

    const handleApprove = async () => {
        try {
            setProcessing(true);
            setError("");
            const res = await approveWithdrawal(requestId);
            const payoutStatus =
                res.data?.payout?.status || res.data?.request?.status;
            setNotice({
                variant: payoutStatus === "FAILED" ? "warning" : "success",
                message:
                    payoutStatus === "PAID"
                        ? "Đã duyệt và chi trả thành công."
                        : payoutStatus === "FAILED"
                          ? "Đã duyệt nhưng chi trả thất bại - tiền đã hoàn lại ví."
                          : "Đã duyệt và gửi lệnh chi trả.",
            });
            setApproveOpen(false);
            await load();
            onChanged?.();
        } catch (err) {
            setError(err.message || "Duyệt yêu cầu thất bại");
            setApproveOpen(false);
        } finally {
            setProcessing(false);
        }
    };

    const handleReject = async () => {
        try {
            setProcessing(true);
            setError("");
            await rejectWithdrawal(requestId, rejectReason.trim());
            setNotice({
                variant: "warning",
                message: "Đã từ chối yêu cầu và hoàn tiền giữ về ví.",
            });
            setRejectOpen(false);
            setRejectReason("");
            await load();
            onChanged?.();
        } catch (err) {
            setError(err.message || "Từ chối yêu cầu thất bại");
            setRejectOpen(false);
        } finally {
            setProcessing(false);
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
            setNotice({
                variant: outcome === "FAILED" ? "warning" : "success",
                message,
            });
            await load();
            onChanged?.();
        } catch (err) {
            setError(err.message || "Đối soát thất bại");
        } finally {
            setProcessing(false);
        }
    };

    // Cảnh báo: đang treo nhưng chưa có mã provider -> có thể đã timeout khi gửi.
    const isStuck =
        request && request.status === "PROCESSING" && !request.payoutReference;

    const renderFooter = () => (
        <>
            {request?.status === "PENDING" && (
                <>
                    <Button
                        variant="secondary"
                        onClick={() => {
                            setRejectReason("");
                            setRejectOpen(true);
                        }}
                        disabled={processing}
                        icon={XCircle}
                        className="border-red-200 text-red-600 hover:bg-red-50"
                    >
                        Từ chối
                    </Button>
                    <Button
                        variant="success"
                        onClick={() => setApproveOpen(true)}
                        disabled={processing}
                        icon={CheckCircle2}
                    >
                        Duyệt &amp; chi trả
                    </Button>
                </>
            )}
            {isActive && RECONCILABLE_STATUSES.includes(request?.status) && (
                <Button
                    variant="primary"
                    onClick={handleReconcile}
                    loading={processing}
                    icon={RefreshCw}
                >
                    Đối soát với cổng chi trả
                </Button>
            )}
            <Button variant="secondary" onClick={onClose} disabled={processing}>
                Đóng
            </Button>
        </>
    );

    return (
        <>
            <DetailPanel
                title="Yêu cầu rút tiền"
                subtitle={
                    request?.requestCode ? (
                        <span className="font-mono">{request.requestCode}</span>
                    ) : null
                }
                icon={Banknote}
                size="xl"
                onClose={onClose}
                footer={renderFooter()}
            >
                {loading ? (
                    <div className="space-y-3">
                        {[0, 1, 2, 3].map((i) => (
                            <div
                                key={i}
                                className="h-20 animate-pulse rounded-xl bg-gray-100"
                            />
                        ))}
                    </div>
                ) : !request ? (
                    <Alert variant="error">
                        {error || "Không tìm thấy yêu cầu"}
                    </Alert>
                ) : (
                    <div className="space-y-4">
                        {error && (
                            <Alert variant="error" onClose={() => setError("")}>
                                {error}
                            </Alert>
                        )}
                        {notice && (
                            <Alert
                                variant={notice.variant}
                                onClose={() => setNotice(null)}
                            >
                                {notice.message}
                            </Alert>
                        )}
                        {isStuck && (
                            <Alert variant="warning">
                                Yêu cầu đang chờ đối soát: lần gọi cổng chi trả
                                trước có thể đã timeout. Không hoàn tiền tự động
                                để tránh chi trả hai lần - hãy đối soát với
                                provider trước.
                            </Alert>
                        )}

                        {/* 1. Thông tin yêu cầu */}
                        <Section icon={FileText} title="Thông tin yêu cầu">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div className="min-w-0">
                                    <p className="text-[11px] font-medium uppercase tracking-wide text-gray-900">
                                        Số tiền yêu cầu
                                    </p>
                                    <p className="mt-1 text-2xl font-semibold tabular-nums text-green-700">
                                        {formatVnd(request.amount)}
                                    </p>
                                </div>
                                <div className="flex flex-col items-start gap-1.5 sm:items-end">
                                    <WithdrawStatusBadge
                                        status={request.status}
                                        meta={WITHDRAW_STATUS_META}
                                    />
                                    <span className="text-xs text-gray-500">
                                        Yêu cầu lúc: {formatDateTime(request.createdAt)}
                                    </span>
                                </div>
                            </div>
                        </Section>

                        {/* 2. Người nhận */}
                        <Section icon={UserRound} title="Người nhận">
                            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Field label="Họ tên">
                                    {request.user?.profile?.fullName || "—"}
                                </Field>
                                <Field label="Vai trò">
                                    {request.user?.role?.roleName ? (
                                        <Badge tone="neutral" size="xs">
                                            {request.user.role.roleName}
                                        </Badge>
                                    ) : (
                                        "—"
                                    )}
                                </Field>
                                <Field label="Email" className="sm:col-span-2">
                                    {request.user?.email || "—"}
                                </Field>
                            </dl>
                        </Section>

                        {/* 3. Tài khoản ngân hàng (ảnh chụp lúc tạo) */}
                        <Section
                            icon={Landmark}
                            title="Tài khoản ngân hàng"
                        >
                            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Field label="Ngân hàng">
                                    {request.bankName || "—"}
                                    {request.bankCode && (
                                        <span className="ml-1 text-xs text-gray-400">
                                            ({request.bankCode})
                                        </span>
                                    )}
                                </Field>
                                <Field label="BIN">
                                    <span className="font-mono">
                                        {request.bankBin || "—"}
                                    </span>
                                </Field>
                                <Field
                                    label="Số tài khoản"
                                    className="sm:col-span-2"
                                >
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="font-mono">
                                            {request.bankAccountNumber || "—"}
                                        </span>
                                        {renderCopy(
                                            request.bankAccountNumber,
                                            "account"
                                        )}
                                    </span>
                                </Field>
                                <Field
                                    label="Chủ tài khoản"
                                    className="sm:col-span-2"
                                >
                                    {request.bankAccountName || "—"}
                                </Field>
                            </dl>
                        </Section>
                    </div>
                )}
            </DetailPanel>

            <ConfirmModal
                isOpen={approveOpen}
                onClose={() => !processing && setApproveOpen(false)}
                onConfirm={handleApprove}
                title="Duyệt yêu cầu rút tiền"
                message={`Duyệt và chi trả ${formatVnd(request?.amount)}?`}
                description="Hệ thống sẽ gửi lệnh chi trả tới cổng thanh toán. Tiền chỉ bị trừ khỏi ví khi cổng xác nhận đã chuyển."
                confirmText="Duyệt & chi trả"
                variant="success"
                loading={processing}
            />
            <ConfirmModal
                isOpen={rejectOpen}
                onClose={() => !processing && setRejectOpen(false)}
                onConfirm={handleReject}
                title="Từ chối yêu cầu rút tiền"
                message="Từ chối yêu cầu này?"
                description="Tiền đang giữ sẽ được hoàn lại vào ví của người yêu cầu."
                confirmText="Từ chối"
                variant="danger"
                loading={processing}
            >
                <label
                    htmlFor="reject-reason"
                    className="mt-4 block text-sm font-medium text-gray-700"
                >
                    Lý do (tuỳ chọn)
                </label>
                <textarea
                    id="reject-reason"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    rows={3}
                    maxLength={255}
                    placeholder="VD: thông tin tài khoản nhận tiền không khớp"
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
            </ConfirmModal>
        </>
    );
}
