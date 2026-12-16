import { CalendarDays, Clock, Ticket, Armchair } from "lucide-react";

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
        </div>
    );
}
