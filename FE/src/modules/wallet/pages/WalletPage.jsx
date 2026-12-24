import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Wallet, ArrowDownLeft, ArrowUpRight, Plus } from "lucide-react";

import Pagination from "../../../components/common/Pagination";
import StatCard from "../../../components/common/stats/StatCard";
import StatsGrid from "../../../components/common/stats/StatsGrid";
import { TableState } from "../../../components/common/table/TableState";
import { Alert } from "../../../components/common/Arlet";
import IconButton from "../../../components/common/button/IconButton";
import { useAuth } from "../../../contexts/AuthContext";
import WithdrawRequestModal from "../components/WithdrawRequestModal";
import WithdrawHistory from "../components/WithdrawHistory";
import BankAccountsPage from "./BankAccountsPage";
import TopupWalletModal from "../components/TopupWalletModal";
import TransactionDetailModal from "../components/TransactionDetailModal";
import { getMyWallet, syncTopup } from "../services/walletService";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";
import {
    formatVnd,
    formatDateTime,
    WALLET_TX_LABELS,
    WALLET_TX_FILTERS,
} from "../constants/walletConstants";

const statusBadge = (tx) => {
    if (tx.type === "WITHDRAW") {
        const status = tx.withdrawStatus || tx.status;
        if (status === "PENDING" || status === "PROCESSING" || status === "APPROVED")
            return { label: "Đang xử lý", cls: "bg-amber-50 text-amber-700" };
        if (status === "PAID" || status === "COMPLETED")
            return { label: "Thành công", cls: "bg-emerald-50 text-emerald-700" };
        return { label: "Đã huỷ / Từ chối", cls: "bg-gray-100 text-gray-600" };
    }
    if (tx.status === "COMPLETED") return { label: "Thành công", cls: "bg-emerald-50 text-emerald-700" };
    if (tx.status === "PENDING") return { label: "Đang xử lý", cls: "bg-amber-50 text-amber-700" };
    return { label: "Thất bại", cls: "bg-red-50 text-red-600" };
};

export default function WalletPage({ embedded = false }) {
    const pageSize = useDefaultPageSize();
    const [wallet, setWallet] = useState(null);
    const [transactions, setTransactions] = useState([]);
    const [txPagination, setTxPagination] = useState(null);
    const [txPage, setTxPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [showWithdrawModal, setShowWithdrawModal] = useState(false);
    const [showTopupModal, setShowTopupModal] = useState(false);
    const [notice, setNotice] = useState(null);
    const [searchParams, setSearchParams] = useSearchParams();
    const [txType, setTxType] = useState("all");
    const [selectedTx, setSelectedTx] = useState(null);
    const [tab, setTab] = useState("transactions");
    const inFlightSyncRef = useRef(new Map());

    const [paymentOptions, setPaymentOptionsState] = useState({ sepay: true });
    const { user } = useAuth();
    const roleName = user?.role || "USER";
    // Chỉ khách hàng nạp tiền; ORGANIZER/ADMIN chỉ có thể rút tiền.
    const canTopup = roleName === "USER";
    // Ví hệ thống (phí sàn của Admin) chỉ theo dõi - không rút.
    const canWithdraw = Boolean(wallet) && wallet.platform !== true;

    const loadWallet = useCallback(async (page = txPage) => {
        try {
            setLoading(true);
            setError("");
            const res = await getMyWallet({ page, pageSize, type: txType });
            setWallet(res.data?.wallet || null);
            if (res.data?.paymentOptions) setPaymentOptionsState(res.data.paymentOptions);
            setTransactions(res.data?.transactions || []);
            setTxPagination(res.data?.pagination || null);
        } catch (err) {
            setError(err.message || "Không thể tải thông tin ví");
        } finally {
            setLoading(false);
        }
    }, [txPage, txType, pageSize]);

    useEffect(() => {
        loadWallet(txPage);
    }, [loadWallet, txPage]);

    useEffect(() => {
        if (!canTopup) return undefined;
        const reference = searchParams.get("topup");
        if (!reference) return undefined;

        const paymentStatus = searchParams.get("payment");
        if (paymentStatus === "cancel") {
            setNotice({ variant: "warning", message: "Bạn đã hủy giao dịch nạp tiền." });
            setSearchParams({}, { replace: true });
            return undefined;
        }
        if (paymentStatus === "error") {
            setNotice({ variant: "error", message: "Thanh toán nạp tiền không thành công. Vui lòng thử lại." });
            setSearchParams({}, { replace: true });
            return undefined;
        }

        let cancelled = false;
        setNotice({
            variant: "success",
            message: `Đang xác nhận kết quả thanh toán cho lượt nạp ${reference}...`,
        });

        const run = async () => {
            try {
                let syncPromise = inFlightSyncRef.current.get(reference);
                if (!syncPromise) {
                    syncPromise = (async () => syncTopup(reference))().finally(() => {
                        inFlightSyncRef.current.delete(reference);
                    });
                    inFlightSyncRef.current.set(reference, syncPromise);
                }
                const res = await syncPromise;
                if (cancelled) return;
                const status = res.data?.topup?.status;
                if (status === "PAID") {
                    setNotice({ variant: "success", message: "Nạp tiền thành công. Số dư ví đã được cập nhật." });
                    await loadWallet(txPage);
                } else {
                    setNotice({
                        variant: "warning",
                        message: "Chưa nhận được xác nhận thanh toán. Nếu bạn đã trả tiền, số dư sẽ tự cập nhật trong ít phút.",
                    });
                }
            } catch {
                // IPN có thể tới chậm; vẫn làm mới ví vài lần phía dưới.
            } finally {
                if (!cancelled) setSearchParams({}, { replace: true });
            }
        };
        run();

        const timers = [4000, 8000, 15000].map((delay) =>
            setTimeout(() => loadWallet(txPage), delay)
        );
        return () => {
            cancelled = true;
            timers.forEach(clearTimeout);
        };
    }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

    const available = wallet?.availableBalance ?? 0;

    const handleWithdrawSuccess = (message) => {
        setShowWithdrawModal(false);
        setNotice({ variant: "success", message });
        loadWallet(txPage);
    };

    const handleTopupSuccess = (message) => {
        setShowTopupModal(false);
        setNotice({ variant: "success", message });
    };

    const tabs = [
        { id: "transactions", label: "Giao dịch" },
        ...(canWithdraw
            ? [
                  { id: "withdrawals", label: "Rút tiền" },
                  { id: "banks", label: "Tài khoản ngân hàng" },
              ]
            : []),
    ];

    return (
        <div className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                {!embedded && <h1 className="text-2xl font-bold text-gray-900">Ví của tôi</h1>}
                <div className={`flex items-center gap-2 ${embedded ? "sm:ml-auto" : ""}`}>
                    {canTopup && (
                        <button
                            type="button"
                            onClick={() => setShowTopupModal(true)}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
                        >
                            <Plus className="h-4 w-4" />
                            Nạp tiền
                        </button>
                    )}
                    {canWithdraw && (
                        <button
                            type="button"
                            onClick={() => setShowWithdrawModal(true)}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
                        >
                            <Plus className="h-4 w-4" />
                            Rút tiền
                        </button>
                    )}
                </div>
            </div>

            {notice && (
                <Alert variant={notice.variant} onClose={() => setNotice(null)}>
                    {notice.message}
                </Alert>
            )}

            {error && <Alert variant="error">{error}</Alert>}

            {/* Số dư */}
            <StatsGrid columns={3}>
                <StatCard
                    label="Số dư khả dụng"
                    value={available}
                    icon={Wallet}
                    iconBg="bg-emerald-600"
                    formatValue={formatVnd}
                    loading={loading && !wallet}
                />
                <StatCard
                    label="Tổng số dư"
                    value={wallet?.balance ?? 0}
                    icon={ArrowDownLeft}
                    iconBg="bg-blue-600"
                    formatValue={formatVnd}
                    loading={loading && !wallet}
                />
                <StatCard
                    label="Đang giữ (chờ rút)"
                    value={wallet?.frozenBalance ?? 0}
                    icon={ArrowUpRight}
                    iconBg="bg-amber-500"
                    formatValue={formatVnd}
                    loading={loading && !wallet}
                />
            </StatsGrid>

            {/* Tab */}
            <div className="flex flex-wrap gap-1 border-b border-gray-200">
                {tabs.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        onClick={() => setTab(item.id)}
                        className={`-mb-px border-b-2 px-3.5 py-2.5 text-sm transition-colors ${
                            tab === item.id
                                ? "border-blue-500 font-semibold text-blue-600"
                                : "border-transparent text-gray-600 hover:text-gray-900"
                        }`}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            {tab === "transactions" && (
                <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                    <div className="flex flex-wrap gap-1.5 border-b border-gray-100 px-4 py-3">
                        {WALLET_TX_FILTERS.filter((item) => {
                            if (!item.roles) return true;
                            return item.roles.includes(roleName);
                        }).map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => {
                                    setTxType(item.key);
                                    setTxPage(1);
                                }}
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                    txType === item.key
                                        ? "bg-blue-600 text-white"
                                        : "text-gray-600 hover:bg-gray-100"
                                }`}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>

                    {loading ? (
                        <TableState state="loading" title="Đang tải lịch sử giao dịch..." />
                    ) : transactions.length === 0 ? (
                        <TableState
                            state="empty"
                            title="Chưa có giao dịch nào"
                            description="Các giao dịch nạp/rút của ví sẽ xuất hiện tại đây."
                        />
                    ) : (
                        <div className="w-full overflow-x-auto">
                            <table className="data-table w-full min-w-[680px] border-collapse text-left text-sm">
                                <thead className="text-xs">
                                    <tr>
                                        <th className="w-12 px-3 py-2.5 font-semibold sm:px-4">STT</th>
                                        <th className="px-4 py-2.5 font-semibold">Loại giao dịch</th>
                                        <th className="px-4 py-2.5 font-semibold">Mã giao dịch</th>
                                        <th className="px-4 py-2.5 text-right font-semibold">Số tiền</th>
                                        <th className="px-4 py-2.5 font-semibold">Trạng thái</th>
                                        <th className="px-4 py-2.5 font-semibold">Thời gian</th>
                                        <th className="px-4 py-2.5 text-center font-semibold">Chi tiết</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {transactions.map((tx, index) => {
                                        const displayAmount =
                                            tx.amount === 0 && tx.withdrawAmount
                                                ? -tx.withdrawAmount
                                                : tx.amount;
                                        const positive = displayAmount > 0;
                                        const badge = statusBadge(tx);
                                        const referenceLabel =
                                            tx.type === "EVENT_REVENUE" && tx.eventName
                                                ? tx.eventName
                                                : tx.type === "EVENT_REVENUE" && tx.orderCode
                                                ? tx.orderCode
                                                : tx.requestCode || tx.id;
                                        return (
                                            <tr key={tx.id} className="transition-colors hover:bg-gray-50/70">
                                                <td className="px-3 py-3 text-gray-500 sm:px-4">
                                                    {((txPagination?.currentPage || 1) - 1) *
                                                        (txPagination?.pageSize || pageSize) +
                                                        index +
                                                        1}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className="flex items-center gap-2 font-medium text-gray-700">
                                                        {positive ? (
                                                            <ArrowDownLeft className="h-4 w-4 shrink-0 text-emerald-500" />
                                                        ) : (
                                                            <ArrowUpRight className="h-4 w-4 shrink-0 text-red-500" />
                                                        )}
                                                        <span className="truncate">
                                                            {WALLET_TX_LABELS[tx.type] || "Giao dịch khác"}
                                                        </span>
                                                    </span>
                                                </td>
                                                <td
                                                    className="max-w-0 truncate px-4 py-3 font-mono text-xs text-gray-500"
                                                    title={referenceLabel}
                                                >
                                                    {referenceLabel}
                                                </td>
                                                <td className={`whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums ${positive ? "text-emerald-600" : "text-red-600"}`}>
                                                    {positive ? "+" : ""}
                                                    {formatVnd(displayAmount)}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3">
                                                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.cls}`}>
                                                        {badge.label}
                                                    </span>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-gray-500">
                                                    {formatDateTime(tx.createdAt)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex justify-center">
                                                        <IconButton
                                                            icon="view"
                                                            title="Xem chi tiết"
                                                            onClick={() => setSelectedTx(tx)}
                                                        />
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {txPagination && txPagination.totalPages > 1 && (
                        <Pagination
                            page={txPagination.currentPage || 1}
                            totalPages={txPagination.totalPages || 1}
                            onPageChange={setTxPage}
                        />
                    )}
                </section>
            )}

            {tab === "withdrawals" && canWithdraw && (
                <WithdrawHistory refreshKey={txPage} />
            )}

            {tab === "banks" && canWithdraw && (
                <section className="rounded-xl border border-gray-200 bg-white p-5">
                    <BankAccountsPage embedded />
                </section>
            )}

            {selectedTx && (
                <TransactionDetailModal
                    transaction={selectedTx}
                    onClose={() => setSelectedTx(null)}
                />
            )}

            {canTopup && showTopupModal && (
                <TopupWalletModal
                    onClose={() => setShowTopupModal(false)}
                    onSuccess={handleTopupSuccess}
                    sepayEnabled={paymentOptions.sepay}
                />
            )}

            {canWithdraw && showWithdrawModal && (
                <WithdrawRequestModal
                    availableBalance={available}
                    platform={wallet?.platform === true}
                    onClose={() => setShowWithdrawModal(false)}
                    onSuccess={handleWithdrawSuccess}
                />
            )}
        </div>
    );
}
