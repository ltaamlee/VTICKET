/**
 * DashboardPanel - Khung section dùng chung cho Admin Dashboard.
 * Giữ tiêu đề, mô tả phụ, hành động bên phải và trạng thái tải/lỗi/rỗng thống nhất.
 */
export default function DashboardPanel({
    title,
    description,
    actions = null,
    children,
    className = "",
    bodyClassName = "p-4 sm:p-5",
}) {
    return (
        <section
            className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}
        >
            <header className="flex flex-col gap-2 border-b border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-slate-900">{title}</h2>
                    {description && (
                        <p className="mt-0.5 text-xs text-slate-500">{description}</p>
                    )}
                </div>
                {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
            </header>
            <div className={`min-w-0 flex-1 ${bodyClassName}`}>{children}</div>
        </section>
    );
}

/** Trạng thái rỗng gọn dùng trong panel. */
export function PanelEmpty({ children, icon: Icon }) {
    return (
        <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            {Icon && <Icon className="h-8 w-8 text-slate-300" aria-hidden="true" />}
            <p className="max-w-sm text-sm text-slate-500">{children}</p>
        </div>
    );
}

/** Khung xương khi đang tải panel. */
export function PanelSkeleton({ rows = 3 }) {
    return (
        <div className="space-y-3" aria-hidden="true">
            {Array.from({ length: rows }).map((_, index) => (
                <div key={index} className="h-12 animate-pulse rounded-xl bg-slate-100" />
            ))}
        </div>
    );
}
