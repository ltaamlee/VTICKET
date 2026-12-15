import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Banknote, Landmark, Plus, CheckCircle2 } from "lucide-react";

import FormPanel, {
    FORM_PANEL_INPUT_CLASS,
    FORM_PANEL_LABEL_CLASS,
} from "../../../components/common/form/FormPanel";
import CurrencyInput from "../../../components/common/form/CurrencyInput";
import { BankLogo } from "./BankSelect";
import BankAccountFormModal from "./BankAccountFormModal";
import {
    createWithdrawal,
    listBankAccounts,
    getWithdrawPolicy,
} from "../services/walletService";
import { formatVnd } from "../constants/walletConstants";

// Khoá idempotency cho mỗi lần mở form: gửi lại cùng khoá không tạo yêu cầu mới.
function newIdempotencyKey() {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function WithdrawRequestModal({
    availableBalance = 0,
    platform = false,
    onClose,
    onSuccess,
}) {
    const [accounts, setAccounts] = useState([]);
    const [loadingAccounts, setLoadingAccounts] = useState(true);
    const [selectedId, setSelectedId] = useState("");

    const [policy, setPolicy] = useState(null);
    const [amount, setAmount] = useState(0);
    const [note, setNote] = useState("");

    const [showAddAccount, setShowAddAccount] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const idempotencyRef = useRef(newIdempotencyKey());

    const loadAccounts = useCallback(async () => {
        try {
            setLoadingAccounts(true);
            const res = await listBankAccounts();
            const list = res.data?.accounts || [];
            setAccounts(list);
            setSelectedId((current) => {
                if (current && list.some((a) => a.id === current)) return current;
                const preferred = list.find((a) => a.isDefault) || list[0];
                return preferred?.id || "";
            });
        } catch (err) {
            setError(err.message || "Không thể tải tài khoản ngân hàng");
        } finally {
            setLoadingAccounts(false);
        }
    }, []);

    useEffect(() => {
        loadAccounts();
        getWithdrawPolicy()
            .then((res) => setPolicy(res.data || null))
            .catch(() => setPolicy(null));
    }, [loadAccounts]);

    // Xem trước phí - chỉ để hiển thị; backend luôn tính lại từ cấu hình.
    const preview = useMemo(() => {
        const value = Math.max(0, Number(amount) || 0);
        let fee = 0;
        if (policy?.feeType === "FIXED") fee = Number(policy.feeValue) || 0;
        else if (policy?.feeType === "PERCENT") {
            fee = Math.round((value * (Number(policy.feeValue) || 0)) / 100);
        }
        fee = Math.min(Math.max(0, fee), value);
        return { amount: value, fee, net: value - fee };
    }, [amount, policy]);

    const handleSubmit = async () => {
        setError("");

        if (!selectedId) {
            setError("Vui lòng chọn tài khoản ngân hàng nhận tiền");
            return;
        }
        if (preview.amount <= 0) {
            setError("Vui lòng nhập số tiền muốn rút");
            return;
        }
        if (policy?.minAmount && preview.amount < policy.minAmount) {
            setError(`Số tiền rút tối thiểu là ${formatVnd(policy.minAmount)}`);
            return;
        }
        if (policy?.maxAmount && preview.amount > policy.maxAmount) {
            setError(`Số tiền rút tối đa là ${formatVnd(policy.maxAmount)}`);
            return;
        }
        if (preview.amount > availableBalance) {
            setError("Số tiền rút vượt quá số dư khả dụng");
            return;
        }
        if (preview.net <= 0) {
            setError("Số tiền sau khi trừ phí phải lớn hơn 0");
            return;
        }

        try {
            setSubmitting(true);
            // Khoá idempotency: bấm gửi nhiều lần chỉ tạo đúng một yêu cầu.
            const idempotencyKey = idempotencyRef.current;
            const res = await createWithdrawal({
                bankAccountId: selectedId,
                amount: preview.amount,
                note: note.trim() || undefined,
                idempotencyKey,
            });
            // Đã gửi xong: lần bấm sau (nếu có) là một yêu cầu mới.
            idempotencyRef.current = newIdempotencyKey();

            const status = res?.data?.request?.status;
            const requiresApproval = res?.data?.requiresApproval === true;
            const message = requiresApproval
                ? "Yêu cầu rút tiền đã được gửi và đang chờ quản trị viên duyệt."
                : status === "PAID"
                  ? "Rút tiền thành công - tiền đã được chi trả về tài khoản ngân hàng của bạn."
                  : status === "FAILED"
                    ? "Chi trả thất bại - toàn bộ tiền đã được hoàn lại vào ví của bạn."
                    : "Yêu cầu đã được gửi đi chi trả. Trạng thái sẽ cập nhật khi cổng chi trả xác nhận.";
            onSuccess?.(message);
        } catch (err) {
            setError(err.message || "Không thể tạo yêu cầu rút tiền");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <FormPanel
                title="Rút tiền về ngân hàng"
                subtitle="Tiền được chi trả tự động về tài khoản đã xác minh của bạn"
                icon={Banknote}
                onClose={onClose}
                onSubmit={handleSubmit}
                loading={submitting}
                error={error}
                submitText="Gửi yêu cầu rút"
            >
                <div className="rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-700">
                    Số dư khả dụng:{" "}
                    <span className="font-semibold">{formatVnd(availableBalance)}</span>
                    {platform && <span className="ml-1">(ví hệ thống)</span>}
                </div>

                {/* Tài khoản nhận tiền */}
                <div>
                    <div className="mb-2 flex items-center justify-between">
                        <label className={`${FORM_PANEL_LABEL_CLASS} mb-0`}>
                            Tài khoản nhận tiền
                        </label>
                        <button
                            type="button"
                            onClick={() => setShowAddAccount(true)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Thêm tài khoản
                        </button>
                    </div>

                    {loadingAccounts ? (
                        <div className="h-16 animate-pulse rounded-lg bg-gray-100" />
                    ) : accounts.length === 0 ? (
                        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-gray-300 px-4 py-6 text-center">
                            <Landmark className="h-6 w-6 text-gray-300" />
                            <p className="text-sm text-gray-500">
                                Bạn chưa lưu tài khoản ngân hàng nào.
                            </p>
                        </div>
                    ) : (
                        <ul className="space-y-2">
                            {accounts.map((account) => {
                                const active = account.id === selectedId;
                                return (
                                    <li key={account.id}>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedId(account.id)}
                                            disabled={submitting}
                                            className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                                                active
                                                    ? "border-blue-500 bg-blue-50/60 ring-1 ring-blue-500/30"
                                                    : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                                            }`}
                                        >
                                            <BankLogo
                                                bank={{
                                                    shortName: account.bankName,
                                                    logo: account.bankLogo,
                                                    code: account.bankCode,
                                                }}
                                                className="h-8 w-8"
                                            />
                                            <span className="min-w-0 flex-1">
                                                <span className="flex items-center gap-1.5">
                                                    <span className="truncate text-sm font-semibold text-gray-900">
                                                        {account.bankName}
                                                    </span>
                                                    {account.isDefault && (
                                                        <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                                                            Mặc định
                                                        </span>
                                                    )}
                                                </span>
                                                <span className="block truncate font-mono text-xs text-gray-600">
                                                    {account.accountNumber}
                                                </span>
                                                <span className="block truncate text-xs text-gray-500">
                                                    {account.accountName}
                                                </span>
                                            </span>
                                            {active && (
                                                <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-600" />
                                            )}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>

                {/* Số tiền */}
                <div>
                    <label className={FORM_PANEL_LABEL_CLASS}>Số tiền muốn rút</label>
                    <CurrencyInput
                        value={amount}
                        onChange={setAmount}
                        disabled={submitting}
                        placeholder={
                            policy?.minAmount
                                ? `Tối thiểu ${policy.minAmount.toLocaleString("vi-VN")}`
                                : "0"
                        }
                        className={FORM_PANEL_INPUT_CLASS}
                    />
                    {policy && (
                        <p className="mt-1.5 text-xs text-gray-500">
                            Hạn mức: {formatVnd(policy.minAmount)} – {formatVnd(policy.maxAmount)}
                        </p>
                    )}
                </div>

                {/* Xem trước phí */}
                <div className="space-y-1.5 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm">
                    <div className="flex justify-between text-gray-600">
                        <span>Số tiền yêu cầu</span>
                        <span className="font-medium">{formatVnd(preview.amount)}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                        <span>Phí rút</span>
                        <span className="font-medium">-{formatVnd(preview.fee)}</span>
                    </div>
                    <div className="flex justify-between border-t border-gray-200 pt-1.5 text-gray-900">
                        <span className="font-semibold">Thực nhận</span>
                        <span className="font-bold text-emerald-600">
                            {formatVnd(preview.net)}
                        </span>
                    </div>
                </div>

                <div>
                    <label className={FORM_PANEL_LABEL_CLASS}>Ghi chú (tùy chọn)</label>
                    <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        maxLength={255}
                        disabled={submitting}
                        placeholder="Ví dụ: rút doanh thu tháng 12"
                        className={FORM_PANEL_INPUT_CLASS}
                    />
                </div>

                <p className="text-xs text-gray-500">
                    Tiền được giữ ngay khi gửi yêu cầu và chỉ trừ khỏi ví khi cổng chi trả xác
                    nhận đã chuyển thành công. Nếu chi trả thất bại, tiền được hoàn lại đầy đủ.
                </p>
            </FormPanel>

            {showAddAccount && (
                <BankAccountFormModal
                    onClose={() => setShowAddAccount(false)}
                    onSuccess={async () => {
                        setShowAddAccount(false);
                        await loadAccounts();
                    }}
                />
            )}
        </>
    );
}
