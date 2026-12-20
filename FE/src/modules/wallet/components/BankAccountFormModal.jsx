import { useState } from "react";
import { Landmark } from "lucide-react";

import FormPanel, {
    FORM_PANEL_INPUT_CLASS,
    FORM_PANEL_LABEL_CLASS,
} from "../../../components/common/form/FormPanel";
import BankSelect from "./BankSelect";
import { createBankAccount, updateBankAccount } from "../services/walletService";

export default function BankAccountFormModal({ account = null, onClose, onSuccess }) {
    const editing = Boolean(account?.id);

    const [bankBin, setBankBin] = useState(account?.bankBin || "");
    const [accountNumber, setAccountNumber] = useState(account?.accountNumber || "");
    const [accountName, setAccountName] = useState(account?.accountName || "");
    const [isDefault, setIsDefault] = useState(Boolean(account?.isDefault));

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async () => {
        setError("");

        if (!bankBin) {
            setError("Vui lòng chọn ngân hàng");
            return;
        }
        const digits = accountNumber.replace(/[^\d]/g, "");
        if (!/^\d{6,20}$/.test(digits)) {
            setError("Số tài khoản phải gồm 6–20 chữ số");
            return;
        }
        if (!accountName.trim()) {
            setError("Vui lòng nhập tên chủ tài khoản");
            return;
        }

        try {
            setSubmitting(true);
            const payload = {
                bankBin,
                accountNumber: digits,
                accountName: accountName.trim(),
                isDefault,
            };

            if (editing) {
                await updateBankAccount(account.id, payload);
                onSuccess?.("Đã cập nhật tài khoản ngân hàng");
            } else {
                await createBankAccount(payload);
                onSuccess?.("Đã thêm tài khoản ngân hàng");
            }
        } catch (err) {
            setError(err.message || "Không thể lưu tài khoản ngân hàng");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <FormPanel
            title={editing ? "Sửa tài khoản ngân hàng" : "Thêm tài khoản ngân hàng"}
            subtitle="Thông tin nhận tiền khi rút từ ví"
            icon={Landmark}
            onClose={onClose}
            onSubmit={handleSubmit}
            loading={submitting}
            error={error}
            submitText={editing ? "Lưu thay đổi" : "Thêm tài khoản"}
        >
            <div>
                <label className={FORM_PANEL_LABEL_CLASS}>Ngân hàng</label>
                <BankSelect
                    value={bankBin}
                    onChange={(bin) => setBankBin(bin)}
                    disabled={submitting}
                />
            </div>

            <div>
                <label className={FORM_PANEL_LABEL_CLASS}>Số tài khoản</label>
                <input
                    type="text"
                    inputMode="numeric"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="VD: 0123456789"
                    disabled={submitting}
                    className={FORM_PANEL_INPUT_CLASS}
                />
            </div>

            <div>
                <label className={FORM_PANEL_LABEL_CLASS}>Tên chủ tài khoản</label>
                <input
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value.toUpperCase())}
                    placeholder="VD: NGUYEN VAN A"
                    disabled={submitting}
                    className={`${FORM_PANEL_INPUT_CLASS} uppercase`}
                />
                <p className="mt-1.5 text-xs text-gray-500">
                    Nhập đúng tên in trên thẻ/tài khoản ngân hàng (không dấu tùy ngân hàng).
                </p>
            </div>

            {!editing && (
                <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input
                        type="checkbox"
                        checked={isDefault}
                        onChange={(e) => setIsDefault(e.target.checked)}
                        disabled={submitting}
                        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    Đặt làm tài khoản mặc định
                </label>
            )}
        </FormPanel>
    );
}
