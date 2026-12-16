import { Fragment } from "react";
import { TableStateContent } from "./TableState";

/**
 * Một thẻ dữ liệu cho mobile: tiêu đề, phụ đề, badge trạng thái, các trường
 * dạng nhãn/giá trị và cụm thao tác.
 */
export function DataCard({
    index,
    title,
    subtitle,
    badges,
    fields = [],
    footer,
    actions,
    onClick,
    className = "",
}) {
    return (
        <article
            className={`rounded-xl border border-gray-200 bg-white p-4 shadow-sm ${className}`}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                    {index != null && (
                        <span className="mt-0.5 inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 px-1.5 text-[11px] font-semibold text-gray-500">
                            {index}
                        </span>
                    )}
                    <div className="min-w-0">
                        {onClick ? (
                            <button
                                type="button"
                                onClick={onClick}
                                className="block w-full max-w-full truncate text-left font-semibold text-gray-900 hover:text-blue-600"
                                title={typeof title === "string" ? title : undefined}
                            >
                                {title}
                            </button>
                        ) : (
                            <p className="truncate font-semibold text-gray-900">
                                {title}
                            </p>
                        )}
                        {subtitle && (
                            <div className="mt-0.5 truncate text-xs text-gray-500">
                                {subtitle}
                            </div>
                        )}
                    </div>
                </div>

                {badges && (
                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                        {badges}
                    </div>
                )}
            </div>

            {fields.length > 0 && (
                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-gray-100 pt-3">
                    {fields.map((field, fieldIndex) =>
                        field ? (
                            <div
                                key={field.key ?? fieldIndex}
                                className={`min-w-0 ${field.className || ""}`}
                            >
                                <dt className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                                    {field.label}
                                </dt>
                                <dd className="mt-0.5 truncate text-xs text-gray-700">
                                    {field.value}
                                </dd>
                            </div>
                        ) : null
                    )}
                </dl>
            )}

            {footer && (
                <div className="mt-3 border-t border-gray-100 pt-3 text-xs text-gray-500">
                    {footer}
                </div>
            )}

            {actions && (
                <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-gray-100 pt-3">
                    {actions}
                </div>
            )}
        </article>
    );
}

/**
 * Danh sách thẻ thay thế cho bảng dữ liệu trên màn hình nhỏ (< md).
 * Tự xử lý trạng thái loading / rỗng dùng chung TableStateContent.
 */
export function DataCardList({
    items = [],
    renderItem,
    loading = false,
    loadingTitle,
    emptyTitle,
    emptyDescription,
    className = "",
    listClassName = "",
}) {
    return (
        <div className={`space-y-3 md:hidden ${className}`}>
            {loading ? (
                <div className="rounded-xl border border-gray-200 bg-white px-4 py-10">
                    <TableStateContent
                        state="loading"
                        title={loadingTitle || "Đang tải dữ liệu..."}
                    />
                </div>
            ) : items.length === 0 ? (
                <div className="rounded-xl border border-gray-200 bg-white px-4 py-10">
                    <TableStateContent
                        state="empty"
                        title={emptyTitle}
                        description={emptyDescription}
                    />
                </div>
            ) : (
                <div className={`space-y-3 ${listClassName}`}>
                    {items.map((item, index) => (
                        <Fragment key={item?.id ?? index}>{renderItem(item, index)}</Fragment>
                    ))}
                </div>
            )}
        </div>
    );
}

export default DataCardList;
