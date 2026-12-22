import { TriangleAlert, CircleAlert, Info, CircleCheck } from "lucide-react";

import Modal from "./Modal";
import Button from "./button/Button";

const icons = {
    danger: TriangleAlert,
    warning: CircleAlert,
    info: Info,
    success: CircleCheck,
};

const styles = {
    danger: {
        icon: "bg-red-100 text-red-500",
        button: "danger",
    },
    warning: {
        icon: "bg-yellow-100 text-yellow-600",
        button: "primary",
    },
    info: {
        icon: "bg-blue-100 text-blue-600",
        button: "primary",
    },
    success: {
        icon: "bg-green-100 text-green-600",
        button: "success",
    },
};

function ConfirmModal({
    isOpen,
    onClose,
    onConfirm,
    title = "Xác nhận",
    message,
    description,
    children,
    variant = "info",
    confirmText = "Xác nhận",
    cancelText = "Hủy",
    loading = false,
}) {
    const Icon = icons[variant] || Info;
    const style = styles[variant] || styles.info;

    return (
        <Modal
            isOpen={isOpen}
            onClose={loading ? undefined : onClose}
            title={title}
            size="md"
            footer={
                <div className="flex justify-end gap-3">
                    <Button
                        variant="secondary"
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                    >
                        {cancelText}
                    </Button>

                    <Button
                        variant={style.button}
                        type="button"
                        onClick={onConfirm}
                        loading={loading}
                    >
                        {loading ? "Đang xử lý..." : confirmText}
                    </Button>
                </div>
            }
        >
            <div className="flex items-start gap-5">
                <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${style.icon}`}
                >
                    <Icon size={24} />
                </div>

                <div className="min-w-0 flex-1">
                    {message && (
                        <p className="text-lg font-semibold text-gray-900">
                            {message}
                        </p>
                    )}

                    {description && (
                        <div className="mt-2 text-sm leading-relaxed text-gray-500">
                            {description}
                        </div>
                    )}

                    {children}
                </div>
            </div>
        </Modal>
    );
}

export default ConfirmModal;
