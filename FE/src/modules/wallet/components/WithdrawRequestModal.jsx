import { useState } from "react";
import { X, Banknote } from "lucide-react";

import { Alert } from "../../../components/common/Arlet";
import { createWithdrawal } from "../services/walletService";
import { formatVnd } from "../constants/walletConstants";

const MIN_AMOUNT = 50000;

export default function WithdrawRequestModal({ availableBalance = 0, platform = false, onClose, onSuccess }) {
    const [amount, setAmount] = useState("");
    const [bankName, setBankName] = useState("");
    const [bankAccountNumber, setBankAccountNumber] = useState("");
    const [bankAccountName, setBankAccountName] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const numericAmount = Number(String(amount).replace(/[^\d]/g, "")) || 0;

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (numericAmount < MIN_AMOUNT) {
            setError(`Số tiền rút tối thiểu là ${formatVnd(MIN_AMOUNT)}`);
            return;
        }
        if (numericAmount > availableBalance) {
            setError("Số tiền rút vượt quá số dư khả dụng");
            return;
        }
        if (!bankName.trim() || !bankAccountNumber.trim() || !bankAccountName.trim()) {
            setError("Vui lòng nhập đầy đủ thông tin nhận tiền");
            return;
        }

        try {
            setSubmitting(true);
            const res = await createWithdrawal({
                amount: numericAmount,
                bankName: bankName.trim(),
                bankAccountNumber: bankAccountNumber.trim(),
                bankAccountName: bankAccountName.trim(),
            });
            onSuccess?.(res.message || "Đã rút tiền thành công");
        } catch (err) {
            setError(err.message || "Không thể tạo yêu cầu rút tiền");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <form
                onSubmit={handleSubmit}
                className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl"
            >
                <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
                    <div className="flex items-center gap-2">
                        <Banknote className="h-5 w-5 text-blue-600" />
                        <h3 className="text-lg font-semibold text-gray-900">Yêu cầu rút tiền</h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="space-y-4 px-6 py-5">
                    <div className="rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-700">
                        Số dư khả dụng: <span className="font-semibold">{formatVnd(availableBalance)}</span>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700">Số tiền muốn rút</label>
                        <input
                            type="text"
                            inputMode="numeric"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="Tối thiểu 50.000"
                            className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700">Ngân hàng</label>
                        <input
                            type="text"
                            value={bankName}
                            onChange={(e) => setBankName(e.target.value)}
                            placeholder="VD: Vietcombank"
                            className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">Số tài khoản</label>
                            <input
                                type="text"
                                value={bankAccountNumber}
                                onChange={(e) => setBankAccountNumber(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                            />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">Tên chủ tài khoản</label>
                            <input
                                type="text"
                                value={bankAccountName}
                                onChange={(e) => setBankAccountName(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm uppercase focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                            />
                        </div>
                    </div>

                    {error && <Alert variant="error">{error}</Alert>}

                    <p className="text-xs text-gray-500">
                        {platform
                            ? "Tiền sẽ được trừ khỏi ví hệ thống ngay khi xác nhận và chuyển về tài khoản bạn nhập."
                            : "Tiền sẽ được trừ khỏi ví ngay khi xác nhận và chuyển về tài khoản ngân hàng bạn nhập."}
                    </p>
                </div>

                <div className="flex justify-end gap-3 border-t border-gray-100 px-6 py-4">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        Hủy
                    </button>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        {submitting ? "Đang gửi..." : "Gửi yêu cầu"}
                    </button>
                </div>
            </form>
        </div>
    );
}
