import { useState } from "react";
import { ChevronDown, RotateCcw, SlidersHorizontal } from "lucide-react";
import Button from "../button/Button";

/**
 * @param {Object} props
 * @param {React.ReactNode} props.children - Các ô tìm kiếm / lọc chính.
 * @param {React.ReactNode} [props.advanced] - Bộ lọc nâng cao (ẩn/hiện).
 * @param {number} [props.activeAdvancedCount] - Số bộ lọc nâng cao đang áp dụng.
 * @param {() => void} [props.onReset] - Hiển thị nút đặt lại nếu có.
 * @param {React.ReactNode} [props.actions] - Hành động bổ sung (nút tạo mới...).
 * @param {string} [props.className]
 */
function Toolbar({ children, advanced, activeAdvancedCount = 0, onReset, actions, className = "" }) {
    const [showAdvanced, setShowAdvanced] = useState(false);

    return (
        <div className={`border-b border-gray-100 p-5 ${className}`}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-1 flex-col gap-3 sm:grid sm:grid-flow-col sm:auto-cols-fr sm:items-center sm:[&>*]:min-w-0">
                    {children}
                </div>

                {(advanced || onReset || actions) && (
                    <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                        {actions}

                        {advanced && (
                            <Button
                                type="button"
                                variant={showAdvanced ? "primary" : "secondary"}
                                onClick={() => setShowAdvanced((prev) => !prev)}
                                aria-expanded={showAdvanced}
                            >
                                <SlidersHorizontal size={16} aria-hidden="true" />
                                Bộ lọc nâng cao
                                {activeAdvancedCount > 0 && (
                                    <span
                                        className={`ml-1 rounded-full px-1.5 text-[11px] font-semibold ${
                                            showAdvanced ? "bg-white/25" : "bg-blue-600 text-white"
                                        }`}
                                    >
                                        {activeAdvancedCount}
                                    </span>
                                )}
                                <ChevronDown
                                    size={15}
                                    aria-hidden="true"
                                    className={`transition-transform ${showAdvanced ? "rotate-180" : ""}`}
                                />
                            </Button>
                        )}

                        {onReset && (
                            <Button type="button" variant="secondary" onClick={onReset}>
                                <RotateCcw size={16} aria-hidden="true" />
                                Đặt lại
                            </Button>
                        )}
                    </div>
                )}
            </div>

            {advanced && showAdvanced && (
                <div className="mt-3 flex flex-col gap-3 rounded-lg border border-gray-200 bg-gray-50/60 p-3 sm:grid sm:grid-flow-col sm:auto-cols-fr sm:items-center sm:[&>*]:min-w-0">
                    {advanced}
                </div>
            )}
        </div>
    );
}

export default Toolbar;
