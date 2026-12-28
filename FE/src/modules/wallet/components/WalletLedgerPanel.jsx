import { useCallback, useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Banknote, Landmark } from "lucide-react";

import Pagination from "../../../components/common/Pagination";
import { TableState } from "../../../components/common/table/TableState";
import { Alert } from "../../../components/common/Arlet";
import { useAuth } from "../../../contexts/AuthContext";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";
import { listAdminTopups, listWalletTransactions } from "../services/walletService";
import { getUsers } from "../../admin/services/userService";
import {
    formatVND,
    formatDateTime,
    WALLET_TX_LABELS,
    WALLET_TX_STATUS_META,
    WALLET_TX_FILTERS,
} from "../constants/walletConstants";

const TOPUP_FILTERS = [
    { key: "all", label: "Tất cả" },
    { key: "PENDING", label: "Chờ thanh toán" },
    { key: "PAID", label: "Đã thanh toán" },
    { key: "EXPIRED", label: "Hết hạn" },
    { key: "CANCELLED", label: "Đã huỷ" },
];

const TOPUP_STATUS_META = {
    PENDING: { label: "Chờ thanh toán", cls: "bg-amber-50 text-amber-700" },
    PAID: { label: "Đã thanh toán", cls: "bg-emerald-50 text-emerald-700" },
    EXPIRED: { label: "Hết hạn", cls: "bg-gray-100 text-gray-600" },
    CANCELLED: { label: "Đã huỷ", cls: "bg-gray-100 text-gray-600" },
};

function FilterBar({ items, value, onChange, filterRoles }) {
    const visibleItems = filterRoles
        ? items.filter((item) => !item.roles || item.roles.includes(filterRoles))
        : items;

    return (
        <div className="flex flex-wrap gap-1.5">
            {visibleItems.map((item) => (
                <button
                    key={item.key}
                    type="button"
                    onClick={() => onChange(item.key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        value === item.key
                            ? "bg-blue-600 text-white shadow-sm"
                            : "text-gray-600 hover:bg-gray-100"
                    }`}
                >
                    {item.label}
                </button>
            ))}
        </div>
    );
}

/**
 * Admin tra cứu lịch sử nạp ví và sổ cái giao dịch ví toàn hệ thống
 *
 * @param {"topups"|"transactions"} kind
 */
export default function WalletLedgerPanel({ kind = "transactions" }) {
    const pageSize = useDefaultPageSize();
    const { user } = useAuth();
    const filterRoles = user?.role || "ADMIN";
    const [rows, setRows] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState("all");
    const [type, setType] = useState("all");
    const [keyword, setKeyword] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [users, setUsers] = useState([]);
    const [userId, setUserId] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (kind !== "transactions") return undefined;
        let cancelled = false;
        // Chỉ Ban tổ chức có ví gắn với tiền hệ thống; ví khách hàng không liên quan.
        getUsers({ page: 1, pageSize: 100, role: "ORGANIZER" })
            .then((res) => {
                if (!cancelled) setUsers(res.data?.users || []);
            })
            .catch(() => {
                if (!cancelled) setUsers([]);
            });
        return () => {
            cancelled = true;
        };
    }, [kind]);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            if (kind === "topups") {
                const res = await listAdminTopups({ page, pageSize, status, keyword });
                setRows(res.data?.topups || []);
                setPagination(res.data?.pagination || null);
            } else {
                const res = await listWalletTransactions({ page, pageSize, status, type, userId });
                setRows(res.data?.transactions || []);
                setPagination(res.data?.pagination || null);
            }
        } catch (err) {
            setError(err.message || "Không thể tải dữ liệu");
            setRows([]);
            setPagination(null);
        } finally {
            setLoading(false);
        }
    }, [kind, page, pageSize, status, type, keyword, userId]);

    useEffect(() => {
        load();
    }, [load]);

    const filters = kind === "topups" ? TOPUP_FILTERS : WALLET_TX_FILTERS;

    return (
        <section className="space-y-3">
            {error && <Alert variant="error">{error}</Alert>}

            <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
                <FilterBar
                    items={filters}
                    filterRoles={kind === "topups" ? null : filterRoles}
                    value={kind === "topups" ? status : type}
                    onChange={(key) => {
                        if (kind === "topups") setStatus(key);
                        else setType(key);
                        setPage(1);
                    }}
                />

                {kind === "topups" ? (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            setKeyword(searchTerm.trim());
                            setPage(1);
                        }}
                        className="flex w-full min-w-0 gap-2 lg:w-80"
                    >
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Mã nạp, mã giao dịch cổng..."
                            className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                        <button
                            type="submit"
                            className="shrink-0 rounded-lg bg-gray-900 px-3 py-2 text-sm font-medium text-white hover:bg-gray-800"
                        >
                            Tìm
                        </button>
                    </form>
                ) : (
                    <div className="flex w-full min-w-0 flex-col gap-2 lg:w-auto sm:flex-row sm:items-center">
                        <select
                            value={userId}
                            onChange={(e) => {
                                setUserId(e.target.value);
                                setPage(1);
                            }}
                            aria-label="Lọc theo chủ ví"
                            className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:w-56"
                        >
                            <option value="">Mọi Ban tổ chức &amp; ví hệ thống</option>
                            {users.map((u) => (
                                <option key={u.id} value={u.id}>
                                    {(u.profile?.fullName || u.email) +
                                        (u.role?.roleName ? ` · ${u.role.roleName}` : "")}
                                </option>
                            ))}
                        </select>
                        <select
                            value={status}
                            onChange={(e) => {
                                setStatus(e.target.value);
                                setPage(1);
                            }}
                            aria-label="Lọc theo trạng thái giao dịch"
                            className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:w-44"
                        >
                            <option value="all">Mọi trạng thái</option>
                            <option value="COMPLETED">Hoàn tất</option>
                            <option value="PENDING">Đang xử lý</option>
                            <option value="REVERSED">Đã đảo</option>
                        </select>
                    </div>
                )}
            </div>

            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                {loading ? (
                    <TableState state="loading" title="Đang tải dữ liệu..." />
                ) : rows.length === 0 ? (
                    <TableState
                        state="empty"
                        title={kind === "topups" ? "Chưa có lượt nạp ví nào" : "Chưa có giao dịch ví nào"}
                    />
                ) : kind === "topups" ? (
                    <div className="w-full overflow-x-auto">
                        <table className="data-table w-full min-w-[760px] text-left text-sm">
                            <thead className="text-xs">
                                <tr>
                                    <th className="w-12 px-4 py-3 font-semibold">STT</th>
                                    <th className="px-4 py-3 font-semibold">Mã nạp</th>
                                    <th className="px-4 py-3 font-semibold">Người nạp</th>
                                    <th className="px-4 py-3 font-semibold">Số tiền</th>
                                    <th className="px-4 py-3 font-semibold">Mã giao dịch cổng</th>
                                    <th className="px-4 py-3 font-semibold">Trạng thái</th>
                                    <th className="px-4 py-3 font-semibold">Thời gian</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {rows.map((row, index) => {
                                    const meta = TOPUP_STATUS_META[row.status] || {
                                        label: row.status,
                                        cls: "bg-gray-100 text-gray-600",
                                    };
                                    return (
                                        <tr key={row.id} className="hover:bg-gray-50/70">
                                            <td className="px-4 py-3 text-gray-500">
                                                {((pagination?.currentPage || 1) - 1) *
                                                    (pagination?.pageSize || pageSize) +
                                                    index +
                                                    1}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs text-gray-600">{row.reference}</td>
                                            <td className="px-4 py-3">
                                                <p className="truncate font-medium text-gray-800">
                                                    {row.user?.profile?.fullName || "—"}
                                                </p>
                                                <p className="truncate text-xs text-gray-500">{row.user?.email}</p>
                                            </td>
                                            <td className="px-4 py-3 font-semibold text-emerald-600">
                                                +{formatVND(row.amount)}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs text-gray-500">
                                                {row.transactionId || "—"}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.cls}`}>
                                                    {meta.label}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-gray-500">
                                                {row.paidAt ? formatDateTime(row.paidAt) : formatDateTime(row.createdAt)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="w-full overflow-x-auto">
                        <table className="data-table w-full min-w-[880px] text-left text-sm">
                            <thead className="text-xs">
                                <tr>
                                    <th className="w-12 px-4 py-3 font-semibold">STT</th>
                                    <th className="px-4 py-3 font-semibold">Loại</th>
                                    <th className="px-4 py-3 font-semibold">Ví nhận</th>
                                    <th className="px-4 py-3 font-semibold">Số tiền</th>
                                    <th className="px-4 py-3 font-semibold">Số dư ví</th>
                                    <th className="px-4 py-3 font-semibold">Nguồn phát sinh</th>
                                    <th className="px-4 py-3 font-semibold">Trạng thái</th>
                                    <th className="px-4 py-3 font-semibold">Thời gian</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {rows.map((row, index) => {
                                    const positive = row.amount > 0;
                                    const meta = WALLET_TX_STATUS_META[row.status] || {
                                        label: row.status,
                                        tone: "neutral",
                                    };
                                    return (
                                        <tr key={row.id} className="hover:bg-gray-50/70">
                                            <td className="px-4 py-3 text-gray-500">
                                                {((pagination?.currentPage || 1) - 1) *
                                                    (pagination?.pageSize || pageSize) +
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
                                                        {WALLET_TX_LABELS[row.type] || row.type}
                                                    </span>
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                {row.wallet?.ownerType === "PLATFORM" ? (
                                                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700">
                                                        <Banknote className="h-3.5 w-3.5" /> Ví hệ thống
                                                    </span>
                                                ) : (
                                                    <>
                                                        <p className="truncate font-medium text-gray-800">
                                                            {row.wallet?.user?.profile?.fullName || "—"}
                                                        </p>
                                                        <p className="truncate text-xs text-gray-500">
                                                            {row.wallet?.user?.email}
                                                            {row.wallet?.user?.role?.roleName
                                                                ? ` · ${row.wallet.user.role.roleName}`
                                                                : ""}
                                                        </p>
                                                    </>
                                                )}
                                            </td>
                                            <td
                                                className={`px-4 py-3 font-semibold ${
                                                    positive ? "text-emerald-600" : "text-red-600"
                                                }`}
                                            >
                                                {positive ? "+" : ""}
                                                {formatVND(row.amount)}
                                            </td>
                                            <td className="px-4 py-3 text-gray-600">
                                                {row.balanceAfter == null ? "—" : formatVND(row.balanceAfter)}
                                            </td>
                                            <td className="px-4 py-3 text-xs text-gray-500">
                                                {row.referenceType === "WALLET_TOPUP" ? (
                                                    <span className="inline-flex items-center gap-1.5 font-medium text-blue-700">
                                                        <Landmark className="h-3.5 w-3.5" /> Cổng SePay
                                                    </span>
                                                ) : (
                                                    <>
                                                        <p className="truncate text-xs text-gray-500">
                                                            {WALLET_REFERENCE_TYPE_LABELS[row.referenceType] || row.referenceType || "—"}
                                                        </p>
                                                        <p className="truncate text-[11px] font-medium text-gray-700">
                                                            {row.type === "EVENT_REVENUE" && row.eventName
                                                                ? row.eventName
                                                                : row.orderCode || row.referenceId || ""}
                                                        </p>
                                                    </>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
                                                    {meta.label}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-gray-500">
                                                {formatDateTime(row.createdAt)}
                                            </td>
                                        </tr>
                                    );
                                })}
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
            </div>
        </section>
    );
}
