import { CalendarDays, Clock, Ticket, Armchair, Repeat2 } from "lucide-react";

import { inputClass, labelClass } from "../../modals/formStyles";

export default function EventScheduleSection({ formData, handleChange }) {
    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center gap-2">
                <CalendarDays size={19} className="text-blue-600" />
                <h3 className="font-semibold text-gray-900">
                    Thời gian sự kiện
                </h3>
            </div>

            {/* Thời gian diễn ra */}
            <section className="space-y-4">
                <div className="flex items-center gap-2">
                    <Clock size={16} className="text-blue-600" />
                    <h4 className="text-sm font-semibold text-gray-800">
                        Thời gian diễn ra
                    </h4>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className={labelClass}>
                            Bắt đầu <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="datetime-local"
                            name="startAt"
                            value={formData.startAt}
                            onChange={handleChange}
                            className={inputClass}
                            required
                        />
                    </div>

                    <div>
                        <label className={labelClass}>
                            Kết thúc <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="datetime-local"
                            name="endAt"
                            value={formData.endAt}
                            min={formData.startAt || undefined}
                            onChange={handleChange}
                            className={inputClass}
                            required
                        />
                    </div>
                </div>
            </section>

            <div className="h-px bg-gray-100" />

            {/* Thời gian mở bán */}
            <section className="space-y-4">
                <div className="flex items-center gap-2">
                    <Ticket size={16} className="text-blue-600" />
                    <h4 className="text-sm font-semibold text-gray-800">
                        Thời gian mở bán vé
                    </h4>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className={labelClass}>
                            Bắt đầu mở bán
                        </label>
                        <input
                            type="datetime-local"
                            name="saleStartAt"
                            value={formData.saleStartAt}
                            max={formData.startAt || undefined}
                            onChange={handleChange}
                            className={inputClass}
                        />
                    </div>

                    <div>
                        <label className={labelClass}>
                            Kết thúc mở bán
                        </label>
                        <input
                            type="datetime-local"
                            name="saleEndAt"
                            value={formData.saleEndAt}
                            min={formData.saleStartAt || undefined}
                            max={formData.startAt || undefined}
                            onChange={handleChange}
                            className={inputClass}
                        />
                    </div>
                </div>
            </section>

            <div className="h-px bg-gray-100" />

            {/* Cấu hình đặt vé */}
            <section className="space-y-4">
                <div className="flex items-center gap-2">
                    <Armchair size={16} className="text-blue-600" />
                    <h4 className="text-sm font-semibold text-gray-800">
                        Cấu hình đặt vé
                    </h4>
                </div>

                <div>
                    <label className={labelClass} htmlFor="seatSelectionMode">
                        Cách chọn ghế
                    </label>
                    <select
                        id="seatSelectionMode"
                        name="seatSelectionMode"
                        value={formData.seatSelectionMode}
                        onChange={handleChange}
                        className={inputClass}
                    >
                        <option value="AUTO">
                            Hệ thống tự xếp ghế theo thứ tự đã cấu hình
                        </option>
                        <option value="MANUAL">
                            Người mua tự chọn ghế
                        </option>
                    </select>
                </div>

                <div>
                    <label className={labelClass} htmlFor="maxTicketsPerOrder">
                        Số vé tối đa mỗi lượt mua
                    </label>
                    <input
                        id="maxTicketsPerOrder"
                        type="number"
                        name="maxTicketsPerOrder"
                        min="1"
                        max="10"
                        step="1"
                        value={formData.maxTicketsPerOrder}
                        onChange={handleChange}
                        className={inputClass}
                    />
                    <p className="mt-1.5 text-xs text-gray-400">
                        Giới hạn từ 1 đến 10 vé mỗi đơn hàng. Để trống mặc định là 10 vé.
                    </p>
                </div>
            </section>

            <div className="h-px bg-gray-100" />

            {/* Cấu hình bán lại vé */}
            <section className="space-y-4">
                <div className="flex items-center gap-2">
                    <Repeat2 size={16} className="text-blue-600" />
                    <h4 className="text-sm font-semibold text-gray-800">
                        Bán lại vé (Resale)
                    </h4>
                </div>

                <label className="flex items-start justify-between gap-4 rounded-xl border border-gray-200 p-3">
                    <span className="min-w-0">
                        <span className="block text-sm font-medium text-gray-800">
                            Cho phép bán lại vé
                        </span>
                        <span className="mt-0.5 block text-xs text-gray-400">
                            Người sở hữu vé có thể đăng bán lại trên sàn.
                        </span>
                    </span>
                    <input
                        type="checkbox"
                        name="resaleEnabled"
                        checked={formData.resaleEnabled !== false}
                        onChange={(e) =>
                            handleChange({
                                target: {
                                    name: "resaleEnabled",
                                    value: e.target.checked,
                                    type: "checkbox",
                                },
                            })
                        }
                        className="mt-1 h-4 w-4 shrink-0 accent-blue-600"
                    />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className={labelClass} htmlFor="resaleEndAt">
                            Hạn chót bán lại
                        </label>
                        <input
                            id="resaleEndAt"
                            type="datetime-local"
                            name="resaleEndAt"
                            value={formData.resaleEndAt}
                            max={formData.startAt || undefined}
                            onChange={handleChange}
                            disabled={formData.resaleEnabled === false}
                            className={inputClass}
                        />
                        <p className="mt-1.5 text-xs text-gray-400">
                            Để trống = hết hạn khi sự kiện bắt đầu.
                        </p>
                    </div>

                    <div>
                        <label className={labelClass} htmlFor="maxResalePrice">
                            Giá bán lại tối đa (đ)
                        </label>
                        <input
                            id="maxResalePrice"
                            type="number"
                            name="maxResalePrice"
                            min="1"
                            step="1000"
                            value={formData.maxResalePrice}
                            onChange={handleChange}
                            disabled={formData.resaleEnabled === false}
                            placeholder="Theo cấu hình hệ thống"
                            className={inputClass}
                        />
                        <p className="mt-1.5 text-xs text-gray-400">
                            Để trống = áp dụng giới hạn chung của sàn.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}
