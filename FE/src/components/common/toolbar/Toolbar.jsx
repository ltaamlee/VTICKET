import { RotateCcw } from "lucide-react";
import Button from "../button/Button";

/**
 * Khung toolbar dùng chung: hàng tìm kiếm + bộ lọc bên trái, nút "Đặt lại" bên phải.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - Các ô tìm kiếm / lọc.
 * @param {() => void} [props.onReset] - Hiển thị nút đặt lại nếu có.
 * @param {React.ReactNode} [props.actions] - Hành động bổ sung (nút tạo mới...).
 * @param {string} [props.className]
 */
function Toolbar({ children, onReset, actions, className = "" }) {
    return (
        <div
            className={`flex flex-col gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between ${className}`}
        >
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
                {children}
            </div>

            {(onReset || actions) && (
                <div className="flex items-center gap-2 sm:justify-end">
                    {actions}

                    {onReset && (
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={onReset}
                        >
                            <RotateCcw size={16} aria-hidden="true" />
                            Đặt lại
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}

export default Toolbar;
