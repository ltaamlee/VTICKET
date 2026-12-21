import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
    Wallet,
    ArrowDownLeft,
    ArrowUpRight,
    Plus,
} from "lucide-react";

import Pagination from "../../../components/common/Pagination";
import { TableState } from "../../../components/common/table/TableState";
import { Alert } from "../../../components/common/Arlet";
import IconButton from "../../../components/common/button/IconButton";
import { useAuth } from "../../../contexts/AuthContext";
import WithdrawRequestModal from "../components/WithdrawRequestModal";
import BankAccountsPage from "./BankAccountsPage";
import TopupWalletModal from "../components/TopupWalletModal";
import TransactionDetailModal from "../components/TransactionDetailModal";
import { getMyWallet, syncTopup, syncTopupPayos, } from "../services/walletService";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";
import {
    formatVnd,
    formatDateTime,
    WALLET_TX_LABELS,
    WALLET_TX_FILTERS,
} from "../constants/walletConstants";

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
    const inFlightSyncRef = useRef(new Map());

    const [paymentOptions, setPaymentOptionsState] = useState({ sepay: true, payos: false });
    const { user } = useAuth();
    const roleName = user?.role || "USER";
    // Mọi vai trò đã đăng nhập đều có ví và có thể rút tiền (kể cả khách hàng).
    const canWithdraw = true;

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
                    syncPromise = (async () => {
                        // Đối soát cả PayOS (nếu lượt nạp được trả qua PayOS) lẫn SePay.
                        await syncTopupPayos(reference).catch(() => { });
                        return syncTopup(reference);
                    })().finally(() => {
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

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                {!embedded && (
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Ví của tôi</h1>
                        <p className="mt-1 text-sm text-gray-500">
                            Nạp tiền và theo dõi lịch sử giao dịch của ví.
                        </p>
                    </div>
                )}
                <div className={`flex items-center gap-2 ${embedded ? "sm:ml-auto" : ""}`}>
                    <button
                        type="button"
                        onClick={() => setShowTopupModal(true)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                    >
                        <Plus className="h-4 w-4" />
                        Nạp tiền
                    </button>
                    {canWithdraw && (
                        <button
                            type="button"
                            onClick={() => setShowWithdrawModal(true)}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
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

            {/* Số dư hiện tại */}
            <div className="flex w-full flex-col gap-1 rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm sm:w-fit sm:min-w-[18rem]">
                <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Wallet className="h-4 w-4 text-gray-400" />
                    Số dư hiện tại
                </div>
                <p className="text-2xl font-bold text-gray-900">{formatVnd(wallet?.balance ?? 0)}</p>
            </div>

            {/* Lịch sử giao dịch */}
            <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">                <div className="border-b border-gray-100 px-5 py-4">
                <h2 className="text-sm font-bold text-gray-900">Lịch sử giao dịch</h2>
                <div className="mt-3 flex flex-wrap gap-1.5">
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
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${txType === item.key
                                ? "bg-blue-600 text-white shadow-sm"
                                : "text-gray-600 hover:bg-gray-100"
                                }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
            </div>

                {loading ? (
                    <TableState
                        state="loading"
                        title="Đang tải lịch sử giao dịch..."
                    />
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
                                    <th className="w-12 px-3 py-3 font-semibold sm:px-4">
                                        STT
                                    </th>
                                    <th className="w-[20%] px-4 py-3 font-semibold">
                                        Loại giao dịch
                                    </th>
                                    <th className="w-[24%] px-4 py-3 font-semibold">
                                        Mã giao dịch
                                    </th>
                                    <th className="w-[16%] px-4 py-3 font-semibold">
                                        Số tiền
                                    </th>
                                    <th className="w-[16%] px-4 py-3 font-semibold">
                                        Trạng thái
                                    </th>
                                    <th className="w-[16%] px-4 py-3 font-semibold">
                                        Thời gian
                                    </th>
                                    <th className="w-[8%] px-4 py-3 text-center font-semibold">
                                        Chi tiết
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {transactions.map((tx, index) => {
                                    const displayAmount =
                                        tx.amount === 0 && tx.withdrawAmount
                                            ? -tx.withdrawAmount
                                            : tx.amount;
                                    const positive = displayAmount > 0;
                                    const statusBadge =
                                        tx.type === "WITHDRAW"
                                            ? tx.status === "PENDING"
                                                ? { label: "Đang yêu cầu", cls: "bg-amber-50 text-amber-700" }
                                                : tx.status === "COMPLETED"
                                                    ? { label: "Thành công", cls: "bg-emerald-50 text-emerald-700" }
                                                    : { label: "Đã huỷ / Từ chối", cls: "bg-gray-100 text-gray-600" }
                                            : tx.status === "COMPLETED"
                                                ? { label: "Thành công", cls: "bg-emerald-50 text-emerald-700" }
                                                : tx.status === "PENDING"
                                                    ? { label: "Đang xử lý", cls: "bg-amber-50 text-amber-700" }
                                                    : { label: "Thất bại", cls: "bg-red-50 text-red-600" };

                                    return (
                                        <tr
                                            key={tx.id}
                                            className="transition-colors hover:bg-gray-50/70"
                                        >
                                            <td className="px-3 py-3 text-gray-500 sm:px-4">
                                                {((txPagination?.currentPage || 1) - 1) *
                                                    (txPagination?.pageSize || 10) +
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
                                                title={tx.requestCode || tx.id}
                                            >
                                                {tx.requestCode || tx.id}
                                            </td>

                                            <td className={`whitespace-nowrap px-4 py-3 font-semibold ${positive ? "text-emerald-600" : "text-red-600"
                                                }`}>
                                                {positive ? "+" : ""}
                                                {formatVnd(displayAmount)}
                                            </td>

                                            <td className="whitespace-nowrap px-4 py-3">
                                                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadge.cls}`}>
                                                    {statusBadge.label}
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

            {selectedTx && (
                <TransactionDetailModal
                    transaction={selectedTx}
                    onClose={() => setSelectedTx(null)}
                />
            )}

            {showTopupModal && (
                <TopupWalletModal
                    onClose={() => setShowTopupModal(false)}
                    onSuccess={handleTopupSuccess}
                    sepayEnabled={paymentOptions.sepay}
                    payosEnabled={paymentOptions.payos}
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

            {/* Tài khoản ngân hàng nhận tiền - gộp trong Ví để không cần mục menu riêng */}
            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                <BankAccountsPage embedded />
            </section>
        </div>
    );
}