import { useCallback, useEffect, useState } from "react";
import { TrendingUp, Wallet, ListOrdered, ArrowLeftRight } from "lucide-react";

import ConfirmModal from "../../../components/common/ConfirmModal";
import Pagination from "../../../components/common/Pagination";
import StatCard from "../../../components/common/stats/StatCard";
import StatsGrid from "../../../components/common/stats/StatsGrid";
import Tabs from "../../../components/common/Tabs";
import { TableState } from "../../../components/common/table/TableState";
import { Alert } from "../../../components/common/Arlet";
import IconButton from "../../../components/common/button/IconButton";
import { WithdrawStatusBadge } from "../../wallet/components/WalletStatCard";
import WithdrawDetailPanel from "../../wallet/components/WithdrawDetailPanel";
import WalletLedgerPanel from "../../wallet/components/WalletLedgerPanel";
import { usePendingCounts } from "../../../contexts/PendingCountsContext";
import {
    getAdminWalletSummary,
    listAllWithdrawals,
    approveWithdrawal,
    rejectWithdrawal,
    reconcileWithdrawal,
} from "../../wallet/services/walletService";
import { getUsers } from "../services/userService";
import { getRoleBadge } from "../../../utils/badgeHelpers";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";
import {
    formatVND,
    formatDateTime,
    WITHDRAW_STATUS_META,
    WITHDRAW_FILTERS,
    RECONCILABLE_WITHDRAW_STATUSES,
} from "../../wallet/constants/walletConstants";

const RECONCILABLE_STATUSES = RECONCILABLE_WITHDRAW_STATUSES;

/**
 * Admin giám sát rút tiền của Ban tổ chức / Admin:
 *  - Xem/tra cứu yêu cầu rút tiền, duyệt/từ chối, đối soát với cổng chi trả.
 *  - Lịch sử rút tiền là chính danh sách yêu cầu này (theo trạng thái/mã/organizer).
 *  - Admin KHÔNG xem sổ cái ví của user; KHÔNG sửa số dư hay chi trả thủ công.
 */
export default function WithdrawManagementPage() {
    const pageSize = useDefaultPageSize();
    const [summary, setSummary] = useState(null);
    const [requests, setRequests] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState("all");
    const [keyword, setKeyword] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);
    const [notice, setNotice] = useState(null);
    const [processingId, setProcessingId] = useState(null);
    const [detailTarget, setDetailTarget] = useState(null);
    const [approveTarget, setApproveTarget] = useState(null);
    const [rejectTarget, setRejectTarget] = useState(null);
    const [rejectReason, setRejectReason] = useState("");
    const [organizerId, setOrganizerId] = useState("");
    const [organizers, setOrganizers] = useState([]);
    const [tab, setTab] = useState("withdrawals");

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
            const res = await listAllWithdrawals({ page, pageSize, status, keyword, organizerId });
            setRequests(res.data?.requests || []);
            setPagination(res.data?.pagination || null);
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Không thể tải danh sách yêu cầu" });
            setRequests([]);
        } finally {
            setLoading(false);
        }
    }, [page, pageSize, status, keyword, organizerId]);

    // Danh sách Ban tổ chức cho bộ lọc.
    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const first = await getUsers({ page: 1, pageSize: 100, role: "ORGANIZER" });
                const totalPages = first.data?.pagination?.totalPages || 1;
                const rest = await Promise.all(
                    Array.from({ length: totalPages - 1 }, (_, i) =>
                        getUsers({ page: i + 2, pageSize: 100, role: "ORGANIZER" }),
                    ),
                );
                if (!cancelled) {
                    setOrganizers([
                        ...(first.data?.users || []),
                        ...rest.flatMap((res) => res.data?.users || []),
                    ]);
                }
            } catch {
                if (!cancelled) setOrganizers([]);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        loadSummary();
    }, [loadSummary]);

    useEffect(() => {
        loadRequests();
    }, [loadRequests]);

    const refresh = async () => {
        await Promise.all([loadRequests(), loadSummary(), refreshPendingCounts()]);
    };

    const handleApprove = async () => {
        const request = approveTarget;
        if (!request) return;
        try {
            setProcessingId(request.id);
            const res = await approveWithdrawal(request.id);
            const payoutStatus = res.data?.payout?.status || res.data?.request?.status;
            setNotice({
                variant: payoutStatus === "FAILED" ? "warning" : "success",
                message:
                    payoutStatus === "PAID"
                        ? `${request.requestCode}: Đã duyệt và chi trả thành công.`
                        : payoutStatus === "FAILED"
                          ? `${request.requestCode}: Đã duyệt nhưng chi trả thất bại - tiền đã hoàn lại ví.`
                          : `${request.requestCode}: Đã duyệt và gửi lệnh chi trả.`,
            });
            await refresh();
            setApproveTarget(null);
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Duyệt yêu cầu thất bại" });
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async () => {
        const request = rejectTarget;
        if (!request) return;
        try {
            setProcessingId(request.id);
            await rejectWithdrawal(request.id, rejectReason.trim());
            setNotice({
                variant: "warning",
                message: `${request.requestCode}: Đã từ chối yêu cầu rút tiền và hoàn tiền giữ về ví.`,
            });
            await refresh();
            setRejectTarget(null);
            setRejectReason("");
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Từ chối yêu cầu thất bại" });
        } finally {
            setProcessingId(null);
        }
    };

    const handleReconcile = async (request) => {
        try {
            setProcessingId(request.id);
            const res = await reconcileWithdrawal(request.id);
            const outcome = res.data?.outcome;
            setNotice({
                variant: outcome === "FAILED" ? "warning" : "success",
                message:
                    outcome === "PAID"
                        ? `${request.requestCode}: provider xác nhận đã chi trả.`
                        : outcome === "FAILED"
                          ? `${request.requestCode}: provider xác nhận chưa chi trả - tiền đã hoàn về ví.`
                          : `${request.requestCode}: provider chưa có kết quả cuối cùng.`,
            });
            await refresh();
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Đối soát thất bại" });
        } finally {
            setProcessingId(null);
        }
    };

    const renderActions = (request) => (
        <>
            <IconButton
                icon="view"
                variant="view"
                title="Xem chi tiết"
                onClick={() => setDetailTarget(request)}
            />
            {request.status === "PENDING" && (
                <>
                    <IconButton
                        icon="approve"
                        variant="approve"
                        title="Duyệt & chi trả"
                        onClick={() => setApproveTarget(request)}
                        disabled={processingId === request.id}
                    />
                    <IconButton
                        icon="reject"
                        variant="reject"
                        title="Từ chối"
                        onClick={() => {
                            setRejectReason("");
                            setRejectTarget(request);
                        }}
                        disabled={processingId === request.id}
                    />
                </>
            )}
            {RECONCILABLE_STATUSES.includes(request.status) && (
                <IconButton
                    icon="refresh"
                    variant="refresh"
                    title="Đối soát với cổng chi trả"
                    onClick={() => handleReconcile(request)}
                    disabled={processingId === request.id}
                />
            )}
        </>
    );

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Ví &amp; Giao dịch</h1>
                <p className="mt-1 text-sm text-gray-500">
                    Quản lý dòng tiền doanh thu của sự kiện Ban tổ chức, duyệt/từ chối yêu cầu rút tiền và tra cứu giao dịch ví hệ thống.
                </p>
            </div>

            {notice && (
                <Alert variant={notice.variant} onClose={() => setNotice(null)}>
                    {notice.message}
                </Alert>
            )}

            <StatsGrid columns={4}>
                <StatCard
                    label="Doanh thu toàn hệ thống"
                    value={summary?.systemRevenue ?? 0}
                    icon={TrendingUp}
                    iconBg="bg-indigo-600"
                    formatValue={formatVND}
                    detail="Tổng doanh thu vé + phí sàn đã ghi sổ"
                />
                <StatCard
                    label="Số dư ví hệ thống"
                    value={summary?.platformWallet?.balance ?? 0}
                    icon={Wallet}
                    iconBg="bg-emerald-600"
                    formatValue={formatVND}
                />
                <StatCard
                    label="Yêu cầu đang xử lý"
                    value={summary?.withdraw?.pendingCount ?? 0}
                    icon={ListOrdered}
                    iconBg="bg-blue-600"
                />
                <StatCard
                    label="Tiền đang giữ chờ chi trả"
                    value={summary?.withdraw?.heldAmount ?? 0}
                    icon={ArrowLeftRight}
                    iconBg="bg-amber-500"
                    formatValue={formatVND}
                />
            </StatsGrid>

            {/* Tab: yêu cầu rút tiền | nạp ví | sổ cái giao dịch */}
            <Tabs
                tabs={[
                    {
                        id: "withdrawals",
                        label: "Yêu cầu rút tiền",
                        icon: ListOrdered,
                        badge: summary?.withdraw?.pendingCount ?? 0,
                    },
                    { id: "transactions", label: "Giao dịch ví", icon: ArrowLeftRight },
                ]}
                activeTab={tab}
                onChange={setTab}
            />

            {tab === "transactions" && <WalletLedgerPanel kind={tab} />}

            {tab === "withdrawals" && (
            <>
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

                <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
                    <select
                        value={organizerId}
                        onChange={(e) => {
                            setOrganizerId(e.target.value);
                            setPage(1);
                        }}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:w-56"
                        aria-label="Lọc theo Ban tổ chức"
                    >
                        <option value="">Tất cả Ban tổ chức</option>
                        {organizers.map((user) => (
                            <option key={user.id} value={user.id}>
                                {user.profile?.fullName || user.email}
                            </option>
                        ))}
                    </select>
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
                            placeholder="Mã yêu cầu, số TK, mã provider..."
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
            </div>

            {/* Danh sách yêu cầu */}
            <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                {loading ? (
                    <TableState state="loading" title="Đang tải danh sách yêu cầu rút tiền..." />
                ) : requests.length === 0 ? (
                    <TableState
                        state="empty"
                        title="Không có yêu cầu rút tiền nào"
                        description="Các yêu cầu rút tiền mới sẽ xuất hiện tại đây."
                    />
                ) : (
                    <>
                        <div className="table-shell">
                            <table className="admin-table w-full min-w-[900px] table-fixed text-left text-sm text-gray-900">
                                <thead className="text-xs">
                                    <tr>
                                        <th className="w-12 px-3 py-3 font-semibold sm:px-4">STT</th>
                                        <th className="w-32 px-3 py-3 font-semibold sm:px-4">Mã</th>
                                        <th className="px-3 py-3 font-semibold sm:px-4">Người yêu cầu</th>
                                        <th className="w-28 px-3 py-3 font-semibold sm:px-4">Số tiền</th>
                                        <th className="hidden w-40 px-3 py-3 font-semibold md:table-cell md:px-4">
                                            Nhận tiền
                                        </th>
                                        <th className="w-28 px-3 py-3 font-semibold md:table-cell md:px-4">
                                            Mã provider
                                        </th>
                                        <th className="w-36 px-3 py-3 font-semibold sm:px-4">Trạng thái</th>
                                        <th className="hidden w-36 px-3 py-3 font-semibold lg:table-cell lg:px-4">
                                            Ngày tạo
                                        </th>
                                        <th className="w-24 px-2 py-3 text-center font-semibold">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {requests.map((request, index) => (
                                        <tr key={request.id} className="hover:bg-gray-50/60">
                                            <td className="px-3 py-4 text-gray-500 sm:px-4">
                                                {((pagination?.currentPage || 1) - 1) *
                                                    (pagination?.pageSize || pageSize) +
                                                    index +
                                                    1}
                                            </td>
                                            <td
                                                className="truncate px-3 py-4 font-mono text-xs text-gray-600 sm:px-4"
                                                title={request.requestCode}
                                            >
                                                {request.requestCode}
                                            </td>
                                            <td className="px-3 py-4 sm:px-4">
                                                <p className="truncate font-medium text-gray-800">
                                                    {request.user?.profile?.fullName || "—"}
                                                </p>
                                                <p className="truncate text-xs text-gray-500">
                                                    {request.user?.email}
                                                </p>
                                                {request.user?.role?.roleName && (
                                                    <span className="mt-1 inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-gray-600">
                                                        {getRoleBadge(request.user.role.roleName).label}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-3 py-4 font-semibold text-gray-900 sm:px-4">
                                                {formatVND(request.amount)}
                                            </td>
                                            <td className="hidden px-3 py-4 text-xs text-gray-600 md:table-cell md:px-4">
                                                <p className="truncate font-medium">{request.bankName}</p>
                                                <p className="truncate">{request.bankAccountNumber}</p>
                                                <p className="truncate text-gray-500">
                                                    {request.bankAccountName}
                                                </p>
                                            </td>
                                            <td className="hidden px-3 py-4 font-mono text-xs text-gray-600 md:table-cell md:px-4">
                                                <p className="truncate" title={request.payoutReference || ""}>
                                                    {request.payoutReference || "—"}
                                                </p>
                                                <p className="truncate text-[10px] text-gray-400">
                                                    {request.payoutProvider || ""}
                                                </p>
                                            </td>
                                            <td className="px-3 py-4 sm:px-4">
                                                <WithdrawStatusBadge
                                                    status={request.status}
                                                    meta={WITHDRAW_STATUS_META}
                                                />
                                                {request.failureReason && (
                                                    <p
                                                        className="mt-1 truncate text-xs text-rose-500"
                                                        title={request.failureReason}
                                                    >
                                                        {request.failureReason}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="hidden px-3 py-4 text-xs text-gray-500 lg:table-cell lg:px-4">
                                                {formatDateTime(request.createdAt)}
                                            </td>
                                            <td className="px-2 py-4">
                                                <div className="flex items-center justify-center gap-1.5">
                                                    {renderActions(request)}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}

                {pagination && (
                    <Pagination
                        page={pagination.currentPage || 1}
                        totalPages={pagination.totalPages || 1}
                        onPageChange={setPage}
                    />
                )}
            </section>

            {/* Chi tiết yêu cầu */}
            {detailTarget && (
                <WithdrawDetailPanel
                    requestId={detailTarget.id}
                    onClose={() => setDetailTarget(null)}
                    onChanged={refresh}
                />
            )}

            <ConfirmModal
                isOpen={Boolean(approveTarget)}
                onClose={() => setApproveTarget(null)}
                onConfirm={handleApprove}
                title="Duyệt và chi trả yêu cầu rút tiền"
                message={`Duyệt và chi trả yêu cầu rút ${approveTarget?.requestCode || ""} (${formatVND(approveTarget?.amount || 0)})?`}
                description="Tiền sẽ được chuyển đến tài khoản đã đăng ký qua cổng chi trả. Hành động này không thể hoàn tác."
                variant="warning"
                confirmText="Duyệt & chi trả"
                loading={Boolean(approveTarget && processingId === approveTarget.id)}
            />

            <ConfirmModal
                isOpen={Boolean(rejectTarget)}
                onClose={() => {
                    setRejectTarget(null);
                    setRejectReason("");
                }}
                onConfirm={handleReject}
                title="Từ chối yêu cầu rút tiền"
                message={`Từ chối yêu cầu rút ${rejectTarget?.requestCode || ""}?`}
                description="Tiền đang giữ sẽ được hoàn lại vào ví của Ban tổ chức."
                variant="danger"
                confirmText="Từ chối"
                loading={Boolean(rejectTarget && processingId === rejectTarget.id)}
            >
                <label className="mt-4 block">
                    <span className="mb-1.5 block text-sm font-medium text-gray-700">
                        Lý do từ chối
                    </span>
                    <textarea
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        rows={3}
                        maxLength={255}
                        placeholder="Nhập lý do từ chối để Ban tổ chức đối chiếu..."
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                </label>
            </ConfirmModal>
            </>
            )}
        </div>
    );
}
