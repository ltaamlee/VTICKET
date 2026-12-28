/**
 * Header trang dùng chung cho Admin / Organizer: tiêu đề + mô tả + actions bên phải.
 * Giữ cùng một cấu trúc trên toàn hệ thống để các trang có cùng nhịp hiển thị.
 */
export default function PageHeader({
    title,
    actions,
    children,
    className = "",
}) {
    return (
        <div className={`flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between ${className}`}>
            <div className="min-w-0">
                <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
            </div>
            {(actions || children) && (
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                    {actions}
                    {children}
                </div>
            )}
        </div>
    );
}
