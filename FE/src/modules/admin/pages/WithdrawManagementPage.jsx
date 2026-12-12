import { useCallback, useEffect, useState } from "react";
import {
    Wallet,
    Clock,
    Banknote,
    CheckCircle2,
    XCircle,
    Send,
} from "lucide-react";

import Pagination from "../../../components/common/Pagination";
import ConfirmModal from "../../../components/common/ConfirmModal";
import { Alert } from "../../../components/common/Arlet";
import StatCard from "../../../components/common/stats/StatCard";
import { WithdrawStatusBadge } from "../../wallet/components/WalletStatCard";
import { usePendingCounts } from "../../../contexts/PendingCountsContext";
import {
    getAdminWalletSummary,
    listAllWithdrawals,
    approveWithdrawal,
    markWithdrawalPaid,
    rejectWithdrawal,
} from "../../wallet/services/walletService";
import {
    formatVnd,
    formatDateTime,
    WITHDRAW_STATUS_META,
    WITHDRAW_FILTERS,
} from "../../wallet/constants/walletConstants";

export default function WithdrawManagementPage() {
    const [summary, setSummary] = useState(null);
    const [requests, setRequests] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState("all");
    const [keyword, setKeyword] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);
    const [notice, setNotice] = useState(null);

    // Hành động
    const [confirmAction, setConfirmAction] = useState(null); // { type, request }
    const [rejectTarget, setRejectTarget] = useState(null);
    const [rejectReason, setRejectReason] = useState("");
    const [processing, setProcessing] = useState(false);
    const { refreshPendingCounts } = usePendingCounts();

    const loadSummary = useCallback(async () => {
        try {
            const res = await getAdminWalletSummary();
            setSummary(res.data);
        } catch {
            setSummary(null);
        }
    }, []);

    const loadRequests = useCallback(async () => {
        try {
            setLoading(true);
            const res = await listAllWithdrawals({ page, status, keyword });
            setRequests(res.data?.requests || []);
            setPagination(res.data?.pagination || null);
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Không thể tải danh sách yêu cầu" });
            setRequests([]);
        } finally {
            setLoading(false);
        }
    }, [page, status, keyword]);

    useEffect(() => {
        loadSummary();
    }, [loadSummary]);

    useEffect(() => {
        loadRequests();
    }, [loadRequests]);

    const refresh = async () => {
        await Promise.all([loadRequests(), loadSummary(), refreshPendingCounts()]);
    };

    const runAction = async () => {
        if (!confirmAction) return;
        const { type, request } = confirmAction;
        try {
            setProcessing(true);
            if (type === "approve") {
                await approveWithdrawal(request.id);
                setNotice({ variant: "success", message: "Đã duyệt yêu cầu rút tiền" });
            } else if (type === "paid") {
                await markWithdrawalPaid(request.id, {});
                setNotice({ variant: "success", message: "Đã xác nhận chuyển khoản" });
            }
            setConfirmAction(null);
            await refresh();
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Thao tác thất bại" });
        } finally {
            setProcessing(false);
        }
    };

    const handleReject = async () => {
        if (!rejectTarget) return;
        try {
            setProcessing(true);
            await rejectWithdrawal(rejectTarget.id, rejectReason);
            setNotice({ variant: "success", message: "Đã từ chối yêu cầu và hoàn tiền về ví" });
            setRejectTarget(null);
            setRejectReason("");
            await refresh();
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Không thể từ chối yêu cầu" });
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Ví & Rút tiền</h1>
                <p className="mt-1 text-sm text-gray-500">
                    Quản lý ví hệ thống (phí sàn) và duyệt yêu cầu rút tiền của người dùng, ban tổ chức.
                </p>
            </div>

            {notice && (
                <Alert variant={notice.variant} onClose={() => setNotice(null)}>
                    {notice.message}
                </Alert>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <StatCard
                    icon={Wallet}
                    label="Số dư ví hệ thống (Admin)"
                    value={summary?.platformWallet?.balance ?? 0}
                    formatValue={formatVnd}
                />
                <StatCard
                    icon={Clock}
                    label="Yêu cầu chờ xử lý"
                    value={summary?.withdraw?.pendingCount ?? 0}
                    iconBg="bg-amber-600"
                />
                <StatCard
                    icon={Banknote}
                    label="Tổng đã chi trả"
                    value={summary?.withdraw?.totalPaidOut ?? 0}
                    formatValue={formatVnd}
                    iconBg="bg-emerald-600"
                />
            </div>

            {/* Bộ lọc */}
            <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap gap-1.5">
                    {WITHDRAW_FILTERS.map((item) => (
                        <button
                            key={item.key}
                            type="button"
                            onClick={() => {
                                setStatus(item.key);
                                setPage(1);
                            }}
                            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                                status === item.key
                                    ? "bg-blue-600 text-white shadow-sm"
                                    : "text-gray-600 hover:bg-gray-100"
                            }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        setKeyword(searchTerm.trim());
                        setPage(1);
                    }}
                    className="flex w-full gap-2 lg:w-80"
                >
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Mã yêu cầu, số TK, chủ TK..."
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                    <button
                        type="submit"
                        className="rounded-lg bg-gray-900 px-3 py-2 text-sm font-medium text-white hover:bg-gray-800"
                    >
                        Tìm
                    </button>
                </form>
            </div>

            {/* Bảng yêu cầu */}
            <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                {loading ? (
                    <div className="space-y-2 p-5">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="h-14 animate-pulse rounded-lg bg-gray-100" />
                        ))}
                    </div>
                ) : requests.length === 0 ? (
                    <p className="px-5 py-12 text-center text-sm text-gray-500">
                        Không có yêu cầu rút tiền nào.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="admin-table w-full table-fixed text-left text-sm text-gray-900">
                            <thead className="text-xs">
                                <tr>
                                    <th className="w-32 px-3 py-3 font-semibold sm:px-4">Mã</th>
                                    <th className="px-3 py-3 font-semibold sm:px-4">Người yêu cầu</th>
                                    <th className="w-28 px-3 py-3 font-semibold sm:px-4">Số tiền</th>
                                    <th className="hidden w-40 px-3 py-3 font-semibold md:table-cell md:px-4">Nhận tiền</th>
                                    <th className="w-36 px-3 py-3 font-semibold sm:px-4">Trạng thái</th>
                                    <th className="hidden w-36 px-3 py-3 font-semibold lg:table-cell lg:px-4">Ngày tạo</th>
                                    <th className="w-28 px-2 py-3 text-right font-semibold">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {requests.map((request) => (
                                    <tr key={request.id} className="hover:bg-gray-50/60">
                                        <td className="truncate px-3 py-3 font-mono text-xs text-gray-600 sm:px-4" title={request.requestCode}>
                                            {request.requestCode}
                                        </td>
                                        <td className="px-3 py-3 sm:px-4">
                                            <p className="truncate font-medium text-gray-800">
                                                {request.user?.profile?.fullName || "—"}
                                            </p>
                                            <p className="truncate text-xs text-gray-500">
                                                {request.user?.email}
                                            </p>
                                            {request.user?.role?.roleName && (
                                                <span className="mt-1 inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-gray-600">
                                                    {request.user.role.roleName}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-3 py-3 font-semibold text-gray-900 sm:px-4">
                                            {formatVnd(request.amount)}
                                        </td>
                                        <td className="hidden px-3 py-3 text-xs text-gray-600 md:table-cell md:px-4">
                                            <p className="truncate font-medium">{request.bankName}</p>
                                            <p className="truncate">{request.bankAccountNumber}</p>
                                            <p className="truncate text-gray-500">{request.bankAccountName}</p>
                                        </td>
                                        <td className="px-3 py-3 sm:px-4">
                                            <WithdrawStatusBadge status={request.status} meta={WITHDRAW_STATUS_META} />
                                            {request.note && (
                                                <p className="mt-1 truncate text-xs text-gray-400" title={request.note}>
                                                    {request.note}
                                                </p>
                                            )}
                                        </td>
                                        <td className="hidden px-3 py-3 text-xs text-gray-500 lg:table-cell lg:px-4">
                                            {formatDateTime(request.createdAt)}
                                        </td>
                                        <td className="px-2 py-3">
                                            <div className="flex items-center justify-end gap-1.5">
                                                {request.status === "PENDING" && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setConfirmAction({ type: "approve", request })
                                                        }
                                                        title="Duyệt"
                                                        className="rounded-lg border border-blue-200 p-1.5 text-blue-600 hover:bg-blue-50"
                                                    >
                                                        <CheckCircle2 className="h-4 w-4" />
                                                    </button>
                                                )}
                                                {["PENDING", "APPROVED"].includes(request.status) && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setConfirmAction({ type: "paid", request })
                                                            }
                                                            title="Đã chuyển khoản"
                                                            className="rounded-lg border border-emerald-200 p-1.5 text-emerald-600 hover:bg-emerald-50"
                                                        >
                                                            <Send className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setRejectTarget(request)}
                                                            title="Từ chối"
                                                            className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                                                        >
                                                            <XCircle className="h-4 w-4" />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {pagination && pagination.totalPages > 1 && (
                    <Pagination
                        page={pagination.currentPage || 1}
                        totalPages={pagination.totalPages || 1}
                        onPageChange={setPage}
                    />
                )}
            </section>

            {/* Xác nhận duyệt / chuyển khoản */}
            <ConfirmModal
                isOpen={Boolean(confirmAction)}
                onClose={() => setConfirmAction(null)}
                onConfirm={runAction}
                title={confirmAction?.type === "paid" ? "Xác nhận chuyển khoản" : "Duyệt yêu cầu rút"}
                message={
                    confirmAction?.type === "paid"
                        ? "Bạn đã chuyển khoản cho yêu cầu này?"
                        : "Duyệt yêu cầu rút tiền?"
                }
                description={
                    confirmAction
                        ? `${confirmAction.request.requestCode} · ${formatVnd(confirmAction.request.amount)} · ${confirmAction.request.bankName} ${confirmAction.request.bankAccountNumber}`
                        : ""
                }
                variant={confirmAction?.type === "paid" ? "warning" : "info"}
                confirmText={confirmAction?.type === "paid" ? "Đã chuyển khoản" : "Duyệt"}
                loading={processing}
            />

            {/* Từ chối */}
            {rejectTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-semibold text-gray-900">Từ chối yêu cầu rút</h3>
                        <p className="mt-1 text-sm text-gray-500">
                            {rejectTarget.requestCode} · {formatVnd(rejectTarget.amount)}
                        </p>
                        <textarea
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            rows={3}
                            placeholder="Lý do từ chối (bắt buộc)..."
                            className="mt-4 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                        <div className="mt-4 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setRejectTarget(null);
                                    setRejectReason("");
                                }}
                                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                disabled={processing || !rejectReason.trim()}
                                onClick={handleReject}
                                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                                {processing ? "Đang xử lý..." : "Từ chối & hoàn tiền"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
