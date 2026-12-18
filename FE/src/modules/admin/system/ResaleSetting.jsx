import { useEffect, useState } from "react";
import {
    Repeat2,
    RefreshCw,
    Save,
    LoaderCircle,
    Percent,
    ShieldCheck,
    Building2,
} from "lucide-react";

import Button from "../../../components/common/button/Button";
import { Alert } from "../../../components/common/Arlet";

import { getSettings, updateSettings } from "../services/systemService";

/**
 * Admin > Quản lý hệ thống > Bán lại vé (Resale).
 *
 * Cấu hình toàn hệ thống:
 * - Bật/tắt sàn bán lại vé.
 * - Hệ số giá bán lại tối đa so với giá gốc (chống đầu cơ).
 * - Có cho Ban tổ chức tự bật/tắt resale theo từng sự kiện hay không.
 */
const initialForm = {
    enabled: true,
    maxPriceMultiplier: 1.5,
    allowOrganizerControl: true,
};

const inputClass =
    "w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-50";

function Toggle({ enabled, onToggle, label }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label={label}
            onClick={onToggle}
            className={`relative h-6 w-11 shrink-0 rounded-full transition ${enabled ? "bg-blue-600" : "bg-gray-300"
                }`}
        >
            <span
                className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${enabled ? "left-6" : "left-1"
                    }`}
            />
        </button>
    );
}

function ResaleSetting({ onAlert }) {
    const [form, setForm] = useState(initialForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const loadSettings = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getSettings();
            const settings = response?.data ?? response;
            const resale = settings?.resale ?? {};

            setForm({
                ...initialForm,
                ...resale,
            });
        } catch (err) {
            setError(err.message || "Không thể tải cấu hình bán lại vé.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSettings();
    }, []);

    const handleToggle = (field) => {
        setForm((prev) => ({ ...prev, [field]: !prev[field] }));
        setError("");
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setError("");

        const multiplier = Number(form.maxPriceMultiplier);

        if (!Number.isFinite(multiplier) || multiplier < 1 || multiplier > 10) {
            setError("Hệ số giá bán lại tối đa phải từ 1 đến 10.");
            return;
        }

        try {
            setSaving(true);

            await updateSettings("resale", {
                enabled: form.enabled,
                maxPriceMultiplier: multiplier,
                allowOrganizerControl: form.allowOrganizerControl,
            });

            onAlert?.({
                variant: "success",
                message:
                    "Cập nhật cấu hình bán lại vé thành công. Thay đổi đã có hiệu lực ngay.",
            });
        } catch (err) {
            setError(err.message || "Không thể lưu cấu hình bán lại vé.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-16 text-gray-500">
                <LoaderCircle size={22} className="mr-2 animate-spin" />
                Đang tải cấu hình bán lại vé...
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {error && (
                <Alert variant="error">{error}</Alert>
            )}

            <form onSubmit={handleSave} className="space-y-6">
                {/* Bật/tắt sàn */}
                <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-5 border-b border-gray-100 pb-4">
                        <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-800">
                            <Repeat2 size={20} />
                            Sàn Resale
                        </h3>
                    </div>

                    <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                            <p className="font-semibold text-gray-800">
                                Cho phép sự kiện sử dụng Resale
                            </p>
                            <p className="mt-1 text-sm text-gray-500">
                                {form.enabled
                                    ? "Sàn đang mở: người dùng có thể bán lại vé."
                                    : "Sàn đang đóng: không ai có thể đăng bán hoặc mua vé bán lại."}
                            </p>
                        </div>

                        <Toggle
                            enabled={form.enabled}
                            label="Cho phép sự kiện sử dụng Resale"
                            onToggle={() => handleToggle("enabled")}
                        />
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-4 border-t border-gray-100 pt-5">
                        <div className="min-w-0">
                            <p className="font-semibold text-gray-800">
                                Cho Ban tổ chức tự cấu hình
                            </p>
                            <p className="mt-1 text-sm text-gray-500">
                                Cho phép BTC bật/tắt, đặt hạn chót và giới hạn giá bán
                                lại riêng cho từng sự kiện. Khi tắt, áp dụng chung cấu
                                hình của Admin.
                            </p>
                        </div>

                        <Toggle
                            enabled={form.allowOrganizerControl}
                            label="Cho Ban tổ chức tự cấu hình"
                            onToggle={() => handleToggle("allowOrganizerControl")}
                        />
                    </div>
                </section>

                {/* Giới hạn giá */}
                <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-5 border-b border-gray-100 pb-4">
                        <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-800">
                            <Percent size={20} />
                            Giới hạn giá bán lại
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                            Giá bán lại tối đa = giá gốc của vé × hệ số. Dùng để chống
                            đầu cơ vé. Đặt 1 là không cho bán cao hơn giá gốc.
                        </p>
                    </div>

                    <div className="max-w-sm">
                        <label
                            htmlFor="maxPriceMultiplier"
                            className="mb-2 block text-sm font-medium text-gray-700"
                        >
                            Hệ số giá bán lại tối đa
                        </label>
                        <div className="relative">
                            <input
                                id="maxPriceMultiplier"
                                type="number"
                                min="1"
                                max="10"
                                step="0.1"
                                value={form.maxPriceMultiplier}
                                onChange={(e) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        maxPriceMultiplier: e.target.value,
                                    }))
                                }
                                className={`${inputClass} pr-12`}
                            />
                            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-medium text-gray-500">
                                ×
                            </span>
                        </div>
                        <p className="mt-2 text-xs text-gray-500">
                            Cho phép từ 1 đến 10. Mặc định 1.5 (tối đa 150% giá gốc).
                        </p>
                    </div>
                </section>

                {/* Nút thao tác */}
                <div className="flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={loadSettings}
                        disabled={saving}
                        className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                    >
                        <RefreshCw size={16} />
                        Tải lại
                    </button>

                    <Button type="submit" variant="primary" disabled={saving}>
                        {saving ? (
                            <LoaderCircle size={16} className="animate-spin" />
                        ) : (
                            <Save size={16} />
                        )}
                        {saving ? "Đang lưu..." : "Lưu thay đổi"}
                    </Button>
                </div>
            </form>
        </div>
    );
}

export default ResaleSetting;
