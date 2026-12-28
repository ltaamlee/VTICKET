import { useState } from "react";
import { X, Wallet, ArrowRight } from "lucide-react";

import { useAlert } from "../../../contexts/AlertContext";
import { createTopup } from "../services/walletService";
import { formatVND } from "../constants/walletConstants";

const MIN_AMOUNT = 10000;
const QUICK_AMOUNTS = [50000, 100000, 200000, 500000, 1000000];

/** Chỉ chấp nhận địa chỉ cổng thanh toán SePay qua HTTPS. */
function isTrustedGateway(url) {
    try {
        const target = new URL(url);
        return (
            target.protocol === "https:" &&
            ["pay.sepay.vn", "pay-sandbox.sepay.vn"].includes(target.hostname)
        );
    } catch {
        return false;
    }
}

/**
 * Modal nạp tiền vào ví qua cổng thanh toán.
 */
export default function TopupWalletModal({
    onClose,
    onSuccess,
    sepayEnabled = true,
}) {
    const [amount, setAmount] = useState("");
    const [method, setMethod] = useState(sepayEnabled ? "SEPAY" : "");
    const [submitting, setSubmitting] = useState(false);
    const { notifyError } = useAlert();
    const noGatewayAvailable = !sepayEnabled;
    const isValidAmount = /^\d+$/.test(amount);
    const numericAmount = isValidAmount ? Number(amount) : 0;

    const handleAmountChange = (value) => {
        if (/^\d*$/.test(value)) {
            setAmount(value);
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (noGatewayAvailable || !method) {
            notifyError("Hiện chưa có cổng thanh toán nào khả dụng");
            return;
        }

        if (!isValidAmount || !Number.isSafeInteger(numericAmount) || numericAmount <= 0) {
            notifyError("Số tiền nạp phải là số lớn hơn 0");
            return;
        }

        if (numericAmount < MIN_AMOUNT) {
            notifyError(`Số tiền nạp tối thiểu là ${formatVND(MIN_AMOUNT)}`);
            return;
        }

        try {
            setSubmitting(true);

            const res = await createTopup({ amount: numericAmount });
            const { checkout, topup } = res.data || {};
            if (!checkout?.url || !checkout?.fields || !isTrustedGateway(checkout.url)) {
                throw new Error("Địa chỉ cổng thanh toán không hợp lệ");
            }

            const form = document.createElement("form");
            form.method = "POST";
            form.action = new URL(checkout.url).href;
            for (const [name, value] of Object.entries(checkout.fields)) {
                const input = document.createElement("input");
                input.type = "hidden";
                input.name = name;
                input.value = String(value);
                form.appendChild(input);
            }
            document.body.appendChild(form);
            form.submit();
            form.remove();

            onSuccess?.(`Đang chuyển tới cổng thanh toán cho lượt nạp ${topup?.reference || ""}`.trim());
        } catch (err) {
            notifyError(err.message || "Không thể tạo lượt nạp tiền");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
            <form
                onSubmit={handleSubmit}
                className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl"
            >
                <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
                    <div className="flex items-center gap-2">
                        <Wallet className="h-5 w-5 text-emerald-600" />
                        <h3 className="text-lg font-semibold text-gray-900">Nạp tiền vào ví</h3>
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
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700">Số tiền muốn nạp</label>
                        <input
                            type="text"
                            inputMode="numeric"
                            autoFocus
                            value={amount}
                            onChange={(e) => handleAmountChange(e.target.value)}
                            placeholder="Tối thiểu 10.000"
                            className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        />
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {QUICK_AMOUNTS.map((value) => (<button
                            key={value}
                            type="button"
                            onClick={() => setAmount(String(value))}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${numericAmount === value
                                ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                                : "border-gray-200 text-gray-600 hover:bg-gray-50"
                                }`}
                        >
                            {formatVND(value)}
                        </button>
                        ))}
                    </div>

                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700">Cổng thanh toán</label>
                        {noGatewayAvailable ? (
                            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                                Tất cả cổng thanh toán hiện đang tạm khóa. Vui lòng thử lại sau.
                            </p>
                        ) : (
                            <div className="grid gap-2">
                                {sepayEnabled && (
                                    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50">
                                        <input
                                            type="radio"
                                            name="topupMethod"
                                            checked={method === "SEPAY"}
                                            onChange={() => setMethod("SEPAY")}
                                            className="h-4 w-4 accent-emerald-600"
                                        />
                                        Chuyển khoản ngân hàng (SePay)
                                    </label>
                                )}
                            </div>
                        )}
                    </div>

                    <p className="text-xs text-gray-500">
                        Bạn sẽ được chuyển sang cổng thanh toán để hoàn tất. Tiền được cộng vào ví ngay khi thanh toán thành công.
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
                        disabled={submitting || noGatewayAvailable}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                        {submitting ? "Đang chuyển..." : "Nạp tiền"}
                        <ArrowRight className="h-4 w-4" />
                    </button>
                </div>
            </form>
        </div>
    );
}
