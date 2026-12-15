import { useCallback, useEffect, useState } from "react";
import { CreditCard, Plus, Star, Trash2, Pencil } from "lucide-react";

import { Alert } from "../../../components/common/Arlet";
import ConfirmModal from "../../../components/common/ConfirmModal";
import { Badge } from "../../../components/common/badge/Badge";
import { BankLogo } from "../components/BankSelect";
import BankAccountFormModal from "../components/BankAccountFormModal";
import {
    listBankAccounts,
    setDefaultBankAccount,
    deleteBankAccount,
} from "../services/walletService";

/**
 * Quản lý tài khoản ngân hàng nhận tiền.
 * - Thêm/sửa/xoá tài khoản, đặt mặc định.
 * - Mọi thao tác đều qua API có xác thực, backend chỉ cho quản lý tài khoản của chính mình.
 */
export default function BankAccountsPage({ embedded = false }) {
    const [accounts, setAccounts] = useState([]);
    const [maxAccounts, setMaxAccounts] = useState(5);
    const [loading, setLoading] = useState(true);
    const [notice, setNotice] = useState(null);

    const [formTarget, setFormTarget] = useState(null); // null | {} (thêm) | account (sửa)
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [processing, setProcessing] = useState(false);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            const res = await listBankAccounts();
            setAccounts(res.data?.accounts || []);
            setMaxAccounts(res.data?.maxAccounts || 5);
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Không thể tải danh sách tài khoản" });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const handleMakeDefault = async (id) => {
        try {
            setProcessing(true);
            await setDefaultBankAccount(id);
            setNotice({ variant: "success", message: "Đã đặt làm tài khoản mặc định" });
            await load();
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Không thể đặt mặc định" });
        } finally {
            setProcessing(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        try {
            setProcessing(true);
            await deleteBankAccount(deleteTarget.id);
            setNotice({ variant: "success", message: "Đã xoá tài khoản ngân hàng" });
            setDeleteTarget(null);
            await load();
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Không thể xoá tài khoản" });
        } finally {
            setProcessing(false);
        }
    };

    const handleFormSuccess = async (message) => {
        setFormTarget(null);
        setNotice({ variant: "success", message });
        await load();
    };

    const canAdd = accounts.length < maxAccounts;

    const accountList = loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1].map((i) => (
                <div key={i} className="h-[7.5rem] animate-pulse rounded-xl bg-gray-100" />
            ))}
        </div>
    ) : accounts.length === 0 ? (
        <button
            type="button"
            onClick={() => setFormTarget({})}
            className="flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-gray-300 px-5 py-10 text-center transition hover:border-blue-300 hover:bg-blue-50/40"
        >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                <CreditCard className="h-5 w-5" />
            </span>
            <span className="text-sm font-medium text-gray-700">
                Chưa có tài khoản ngân hàng
            </span>
            <span className="text-xs text-gray-500">
                Thêm tài khoản nhận tiền để rút tiền từ ví.
            </span>
        </button>
    ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
            {accounts.map((account) => (
                <li
                    key={account.id}
                    className={`relative flex flex-col gap-3 rounded-xl border p-4 transition ${
                        account.isDefault
                            ? "border-blue-200 bg-gradient-to-br from-blue-50/60 to-white shadow-sm"
                            : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm"
                    }`}
                >
                    <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-3">
                            <BankLogo
                                bank={{
                                    shortName: account.bankName,
                                    logo: account.bankLogo,
                                    code: account.bankCode,
                                }}
                                className="h-10 w-10 shrink-0 rounded-lg"
                            />
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-gray-900">
                                    {account.bankName}
                                </p>
                                <p className="truncate font-mono text-xs text-gray-600">
                                    {account.accountNumber}
                                </p>
                            </div>
                        </div>
                        {account.isDefault && (
                            <Badge tone="warning" size="xs" icon={Star}>
                                Mặc định
                            </Badge>
                        )}
                    </div>

                    <div className="flex items-end justify-between gap-2 border-t border-dashed border-gray-200 pt-2.5">
                        <div className="min-w-0">
                            <p className="text-[10px] font-medium uppercase tracking-wide text-gray-400">
                                Chủ tài khoản
                            </p>
                            <p className="truncate text-xs font-medium text-gray-700">
                                {account.accountName}
                            </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                            {!account.isDefault && (
                                <button
                                    type="button"
                                    onClick={() => handleMakeDefault(account.id)}
                                    disabled={processing}
                                    title="Đặt làm mặc định"
                                    className="rounded-lg border border-amber-200 p-1.5 text-amber-600 transition hover:bg-amber-50 disabled:opacity-50"
                                >
                                    <Star className="h-3.5 w-3.5" />
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setFormTarget(account)}
                                title="Sửa"
                                className="rounded-lg border border-gray-200 p-1.5 text-gray-600 transition hover:bg-gray-50"
                            >
                                <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setDeleteTarget(account)}
                                title="Xoá"
                                className="rounded-lg border border-red-200 p-1.5 text-red-600 transition hover:bg-red-50"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>
                </li>
            ))}
        </ul>
    );

    return (
        <div className="space-y-4">
            {/* Tiêu đề + thao tác */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                {!embedded ? (
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Tài khoản ngân hàng</h1>
                        <p className="mt-1 text-sm text-gray-500">
                            Lưu tài khoản nhận tiền để rút tiền từ ví nhanh hơn.
                        </p>
                    </div>
                ) : (
                    <div className="flex items-center gap-2">
                        <h2 className="text-sm font-bold text-gray-900">Tài khoản nhận tiền</h2>
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">
                            {accounts.length}/{maxAccounts}
                        </span>
                    </div>
                )}

                <button
                    type="button"
                    onClick={() => setFormTarget({})}
                    disabled={!canAdd}
                    title={canAdd ? undefined : `Đã đạt giới hạn ${maxAccounts} tài khoản`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50 sm:ml-auto"
                >
                    <Plus className="h-4 w-4" />
                    Thêm tài khoản
                </button>
            </div>

            {notice && (
                <Alert variant={notice.variant} onClose={() => setNotice(null)}>
                    {notice.message}
                </Alert>
            )}

            {embedded ? (
                accountList
            ) : (
                <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                    {accountList}
                </section>
            )}

            {formTarget && (
                <BankAccountFormModal
                    account={formTarget.id ? formTarget : null}
                    onClose={() => setFormTarget(null)}
                    onSuccess={handleFormSuccess}
                />
            )}

            <ConfirmModal
                isOpen={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                title="Xoá tài khoản ngân hàng"
                message="Bạn chắc chắn muốn xoá tài khoản này?"
                description={
                    deleteTarget
                        ? `${deleteTarget.bankName} · ${deleteTarget.accountNumber} · ${deleteTarget.accountName}`
                        : ""
                }
                variant="danger"
                confirmText="Xoá"
                loading={processing}
            />
        </div>
    );
}
