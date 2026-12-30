import { useState } from "react";
import { Plus, Trash2, Ticket } from "lucide-react";

import { inputClass } from "../../modals/formStyles";

const DEFAULT_TICKET_TIER = { name: "Vé tham gia", price: "0", capacity: "100" };

function normalizeTier(tier) {
    return {
        name: String(tier?.name ?? "").trim(),
        price: Number(tier?.price ?? 0),
        capacity: Number(tier?.capacity ?? 0),
    };
}

/**
 * Cấu hình hạng vé độc lập cho sự kiện không dùng sơ đồ ghế
 * (hội thảo trực tuyến, sự kiện vé tham gia...).
 */
export default function EventTicketTiersSection({ tiers, onChange }) {
    const [error, setError] = useState("");

    const list = Array.isArray(tiers) && tiers.length > 0 ? tiers : [];

    const updateTier = (index, field, value) => {
        const next = list.map((tier, i) =>
            i === index ? { ...tier, [field]: value } : tier
        );
        onChange(next);
        setError("");
    };

    const addTier = () => {
        const suggestedName =
            list.length === 0 ? DEFAULT_TICKET_TIER.name : `Hạng vé ${list.length + 1}`;
        onChange([...list, { ...DEFAULT_TICKET_TIER, name: suggestedName }]);
        setError("");
    };

    const removeTier = (index) => {
        onChange(list.filter((_, i) => i !== index));
        setError("");
    };

    const handleBlurValidate = () => {
        const normalized = list.map(normalizeTier);
        if (normalized.some((t) => !t.name)) {
            setError("Vui lòng nhập tên cho mọi hạng vé.");
            return;
        }
        if (normalized.some((t) => !Number.isFinite(t.price) || t.price < 0)) {
            setError("Giá vé không hợp lệ (phải ≥ 0).");
            return;
        }
        if (normalized.some((t) => !Number.isInteger(t.capacity) || t.capacity < 1)) {
            setError("Số lượng vé phải là số nguyên ≥ 1.");
            return;
        }
        if (new Set(normalized.map((t) => t.name.toLowerCase())).size !== normalized.length) {
            setError("Tên hạng vé không được trùng nhau.");
            return;
        }
        setError("");
    };

    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                        <Ticket size={16} className="text-blue-600" />
                        Cấu hình hạng vé
                    </h4>
                    <p className="mt-1 text-xs text-gray-500">
                        Sự kiện không gắn sơ đồ ghế: khai báo trực tiếp hạng vé, giá và số lượng.
                        Khách mua chỉ chọn hạng vé và số lượng, không cần chọn ghế.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={addTier}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                >
                    <Plus size={14} />
                    Thêm hạng vé
                </button>
            </div>

            {list.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center">
                    <p className="text-xs text-gray-500">Chưa có hạng vé nào.</p>
                    <button
                        type="button"
                        onClick={addTier}
                        className="mt-2 text-xs font-semibold text-blue-600 hover:underline"
                    >
                        + Thêm hạng vé đầu tiên
                    </button>
                </div>
            ) : (
                <div className="mt-4 space-y-2.5">
                    {list.map((tier, index) => (
                        <div
                            key={tier.clientId || `tier-${index}`}
                            className="grid grid-cols-1 items-end gap-2 rounded-xl border border-gray-100 bg-gray-50/70 p-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
                        >
                            <label className="block">
                                <span className="mb-1 block text-[11px] font-medium text-gray-600">
                                    Tên hạng vé
                                </span>
                                <input
                                    name={`ticketTierName${index}`}
                                    value={tier.name || ""}
                                    onChange={(e) => updateTier(index, "name", e.target.value)}
                                    onBlur={handleBlurValidate}
                                    placeholder="Ví dụ: Vé tham gia, Vé VIP..."
                                    required
                                    className={inputClass}
                                />
                            </label>
                            <label className="block">
                                <span className="mb-1 block text-[11px] font-medium text-gray-600">
                                    Giá vé (VND)
                                </span>
                                <input
                                    type="number"
                                    min="0"
                                    step="1000"
                                    name={`ticketTierPrice${index}`}
                                    value={tier.price ?? ""}
                                    onChange={(e) => updateTier(index, "price", e.target.value)}
                                    onBlur={handleBlurValidate}
                                    required
                                    className={inputClass}
                                />
                            </label>
                            <label className="block">
                                <span className="mb-1 block text-[11px] font-medium text-gray-600">
                                    Số lượng
                                </span>
                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    name={`ticketTierCapacity${index}`}
                                    value={tier.capacity ?? ""}
                                    onChange={(e) => updateTier(index, "capacity", e.target.value)}
                                    onBlur={handleBlurValidate}
                                    required
                                    className={inputClass}
                                />
                            </label>
                            <button
                                type="button"
                                onClick={() => removeTier(index)}
                                aria-label={`Xóa hạng vé ${tier.name || index + 1}`}
                                className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            >
                                <Trash2 size={15} />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
        </div>
    );
}
