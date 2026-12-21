import { useState } from "react";
import { X, Wallet, ArrowRight } from "lucide-react";

import { Alert } from "../../../components/common/Arlet";
import { createTopup, createTopupPayos } from "../services/walletService";
import { formatVnd } from "../constants/walletConstants";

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
 * Sau khi thanh toán, cổng chuyển về /wallet?topup=<reference> để ví tự đối soát.
 */
export default function TopupWalletModal({
    onClose,
    onSuccess,
    sepayEnabled = true,
    payosEnabled = false,
}) {
    const [amount, setAmount] = useState("");
    const [method, setMethod] = useState(sepayEnabled ? "SEPAY" : payosEnabled ? "PAYOS" : "");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const noGatewayAvailable = !sepayEnabled && !payosEnabled;
    const numericAmount = Number(String(amount).replace(/[^\d]/g, "")) || 0;

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (noGatewayAvailable || !method) {
            setError("Hiện chưa có cổng thanh toán nào khả dụng");
            return;
        }

        if (numericAmount < MIN_AMOUNT) {
            setError(`Số tiền nạp tối thiểu là ${formatVnd(MIN_AMOUNT)}`);
            return;
        }

        try {
            setSubmitting(true);

            if (method === "PAYOS") {
                const res = await createTopupPayos({ amount: numericAmount });
                const data = res.data || {};
                if (!data.checkoutUrl) throw new Error("Không nhận được link thanh toán PayOS");
                onSuccess?.(`Đang chuyển tới PayOS cho lượt nạp ${data.topup?.reference || ""}`.trim());
                window.location.href = data.checkoutUrl;
                return;
            }

            const res = await createTopup({ amount: numericAmount });
            const { checkout, topup } = res.data || {};
            if (!checkout?.url || !checkout?.fields || !isTrustedGateway(checkout.url)) {
                throw new Error("Địa chỉ cổng thanh toán không hợp lệ");
            }

            // Dựng form ẩn và submit sang cổng thanh toán SePay.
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
            setError(err.message || "Không thể tạo lượt nạp tiền");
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
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="Tối thiểu 10.000"
                            className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        />
                        {numericAmount > 0 && (
                            <p className="mt-1 text-xs text-gray-500">{formatVnd(numericAmount)}</p>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {QUICK_AMOUNTS.map((value) => (                            <button
                                key={value}
                                type="button"
                                onClick={() => setAmount(String(value))}
                                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                                    numericAmount === value
                                        ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                                        : "border-gray-200 text-gray-600 hover:bg-gray-50"
                                }`}
                            >
                                {formatVnd(value)}
                            </button>
                        ))}
                    </div>

                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700">Cổng thanh toán</label>
                        {noGatewayAvailable ? (
                            <Alert variant="warning">
                                Tất cả cổng thanh toán hiện đang tạm khóa. Vui lòng thử lại sau.
                            </Alert>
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
                                {payosEnabled && (
                                    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50">
                                        <input
                                            type="radio"
                                            name="topupMethod"
                                            checked={method === "PAYOS"}
                                            onChange={() => setMethod("PAYOS")}
                                            className="h-4 w-4 accent-emerald-600"
                                        />
                                        Cổng PayOS (QR / thẻ)
                                    </label>
                                )}
                            </div>
                        )}
                    </div>

                    {error && <Alert variant="error">{error}</Alert>}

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
