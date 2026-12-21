import { AlertCircle, Inbox, Loader2, RotateCcw } from "lucide-react";

const FALLBACK_ICONS = {
    empty: Inbox,
    error: AlertCircle,
};

const FALLBACK_TITLES = {
    empty: "Chưa có dữ liệu",
    error: "Đã xảy ra lỗi",
};

/**
 * Nội dung trạng thái dùng chung cho các bảng dữ liệu.
 * Render phần thân (icon + tiêu đề + mô tả) để tái sử dụng cho cả
 * hàng trong <tbody> lẫn khối độc lập ngoài bảng.
 */
export function TableStateContent({
    state = "empty",
    title,
    description,
    icon: Icon,
    onRetry,
    retryLabel = "Thử lại",
}) {
    const isLoading = state === "loading";
    const ResolvedIcon = Icon || FALLBACK_ICONS[state] || Inbox;

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 text-slate-500">
                <Loader2 className="h-6 w-6 animate-spin text-blue-600" aria-hidden="true" />
                <span className="text-sm">{title || "Đang tải dữ liệu..."}</span>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center gap-2">
            <ResolvedIcon
                className={`h-9 w-9 ${state === "error" ? "text-rose-400" : "text-slate-300"}`}
                aria-hidden="true"
            />
            <p className="text-sm font-medium text-slate-600">
                {title || FALLBACK_TITLES[state] || FALLBACK_TITLES.empty}
            </p>
            {description && (
                <p className="max-w-sm text-xs text-slate-400">{description}</p>
            )}
            {onRetry && (
                <button
                    type="button"
                    onClick={onRetry}
                    className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    {retryLabel}
                </button>
            )}
        </div>
    );
}

/**
 * Hàng trạng thái cho <tbody>. Dùng khi bảng đang tải / rỗng / lỗi.
 * @param {Object} props
 * @param {"loading"|"empty"|"error"} [props.state="empty"]
 * @param {number} props.colSpan - Số cột của bảng (bắt buộc để hàng không lệch).
 */
export function TableStateRow({ colSpan, className = "", ...props }) {
    return (
        <tr>
            <td
                colSpan={colSpan}
                className={`px-5 py-12 text-center ${className}`}
            >
                <TableStateContent {...props} />
            </td>
        </tr>
    );
}

/**
 * Khối trạng thái độc lập, dùng khi bảng được ẩn hẳn (ví dụ: chưa có dữ liệu
 * nên không render <table>).
 */
export function TableState({ className = "", ...props }) {
    return (
        <div className={`px-5 py-12 text-center ${className}`}>
            <TableStateContent {...props} />
        </div>
    );
}

export default TableState;
