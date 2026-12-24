import { NavLink } from "react-router-dom";
import { ChevronsLeft, ChevronsRight, Repeat2 } from "lucide-react";
import { useSystemSettings } from "../../contexts/SystemSettingsContext";

const menuItems = [
    {
        label: "Dashboard",
        path: "/organizer/dashboard",
        icon: (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 13h8V3H3v10Zm0 8h8v-4H3v4Zm12 0h6V11h-6v10Zm0-18v4h6V3h-6Z" />
            </svg>
        ),
    },
    {
        label: "Quản lý sự kiện",
        path: "/organizer/events",
        icon: (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
            </svg>
        ),
    },
    {
        label: "Quản lý đơn hàng",
        path: "/organizer/orders",
        icon: (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9h6m-6 4h4" />
            </svg>
        ),
    },
    {
        label: "Vé & Check-in",
        path: "/organizer/tickets",
        icon: (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7Z" />
                <path strokeLinecap="round" strokeDasharray="2 2" d="M12 5v14" />
            </svg>
        ),
    },
    {
        label: "Doanh thu",
        path: "/organizer/revenue",
        group: "Tài chính",
        icon: (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 17l5-6 4 3 5-7 4 4M21 7v5h-5" />
            </svg>
        ),
    },
    {
        label: "Ví & Giao dịch",
        path: "/organizer/wallet",
        group: "Tài chính",
        icon: (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1H5a2 2 0 0 0-2 2V7Zm0 3a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7Zm14 3h.01" />
            </svg>
        ),
    },
    {
        label: "Quản lý Resale",
        path: "/organizer/resales",
        icon: <Repeat2 className="h-5 w-5" aria-hidden="true" />,
    },
    {
        label: "Hồ sơ cá nhân",
        path: "/organizer/profile",
        icon: (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M20 21a8 8 0 0 0-16 0m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />
            </svg>
        ),
    },
];

function OrganizerSidebar({ sidebarOpen, setSidebarOpen, onLogout, collapsed = false, onToggleCollapse }) {
    const { settings } = useSystemSettings();
    return (
        <div>
            {/* Overlay mobile */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/50 sm:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                id="organizer-sidebar"
                aria-label="Sidebar ban tổ chức"
                data-collapsed={collapsed || undefined}
                className={`fixed left-0 top-0 z-50 h-screen border-r border-gray-200 bg-white transition-all duration-300 ${
                    collapsed ? "w-20" : "w-64"
                } ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} sm:translate-x-0`}
            >
                <div className="flex h-full flex-col overflow-y-auto px-3 py-4">
                    {/* Logo */}
                    <div className={`mb-8 flex items-center gap-3 py-2 ${collapsed ? "justify-center px-0" : "px-2"}`}>
                        {settings?.logoUrl ? (
                            <img
                                src={settings.logoUrl}
                                alt={settings.title || "Logo"}
                                className="h-10 w-10 shrink-0 rounded-xl object-contain bg-white border border-gray-200 p-0.5"
                            />
                        ) : (
                            <div
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-xl font-bold text-white"
                                style={{ backgroundColor: settings?.primaryColor || undefined }}
                            >
                                {(settings?.title || "V").charAt(0).toUpperCase()}
                            </div>
                        )}

                        {!collapsed && (
                            <div className="min-w-0">
                                <h1 className="truncate text-lg font-bold text-gray-900">
                                    {settings?.title || "VTICKET"}
                                </h1>
                                <p className="text-xs text-gray-500">
                                    Organizer Panel
                                </p>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={() => setSidebarOpen(false)}
                            aria-label="Đóng sidebar"
                            className="ml-auto rounded-lg p-2 text-gray-500 hover:bg-gray-100 sm:hidden"
                        >
                            <svg
                                className="h-5 w-5"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                aria-hidden="true"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="m6 6 12 12M18 6 6 18"
                                />
                            </svg>
                        </button>
                    </div>

                    {/* Menu */}
                    <ul className="flex-1 space-y-2 font-medium">
                        {menuItems.map((item, index) => {
                            const prevGroup = index > 0 ? menuItems[index - 1].group : null;
                            return (
                            <li key={item.path}>
                                {item.group && item.group !== prevGroup && !collapsed && (
                                    <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                                        {item.group}
                                    </p>
                                )}
                                {item.group && item.group !== prevGroup && collapsed && (
                                    <div className="mx-auto my-2 h-px w-8 bg-gray-200" />
                                )}
                                <NavLink
                                    to={item.path}
                                    end
                                    title={collapsed ? item.label : undefined}
                                    onClick={() => setSidebarOpen(false)}
                                    className={({ isActive }) =>
                                        `group flex items-center rounded-lg py-3 transition-colors ${
                                            collapsed ? "justify-center px-0" : "px-3"
                                        } ${
                                            isActive
                                                ? "bg-indigo-50 text-indigo-700"
                                                : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                                        }`
                                    }
                                >
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center">
                                        {item.icon}
                                    </span>

                                    {!collapsed && (
                                        <span className="ml-3 text-sm">
                                            {item.label}
                                        </span>
                                    )}
                                </NavLink>
                            </li>
                            );
                        })}
                    </ul>

                    {/* Đăng xuất + thu gọn sidebar */}
                    <div className="mt-6 space-y-2 border-t border-gray-200 pt-4">
                        <button
                            type="button"
                            onClick={onLogout}
                            title={collapsed ? "Đăng xuất" : undefined}
                            className={`group flex w-full items-center rounded-lg py-3 text-sm font-medium text-gray-600 transition-colors hover:bg-red-50 hover:text-red-600 ${collapsed ? "justify-center px-0" : "px-3"}`}
                        >
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center">
                                <svg
                                    className="h-5 w-5"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    aria-hidden="true"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M10 17l5-5-5-5m5 5H3m9-9h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"
                                    />
                                </svg>
                            </span>

                            {!collapsed && <span className="ml-3">Đăng xuất</span>}
                        </button>

                        {/* Bật/tắt mở rộng - thu gọn (chỉ desktop) */}
                        {onToggleCollapse && (
                            <button
                                type="button"
                                onClick={onToggleCollapse}
                                title={collapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
                                aria-label={collapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
                                aria-pressed={collapsed}
                                className={`hidden w-full items-center rounded-lg py-3 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 sm:flex ${collapsed ? "justify-center px-0" : "px-3"}`}
                            >
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center">
                                    {collapsed ? (
                                        <ChevronsRight className="h-5 w-5" aria-hidden="true" />
                                    ) : (
                                        <ChevronsLeft className="h-5 w-5" aria-hidden="true" />
                                    )}
                                </span>
                                {!collapsed && <span className="ml-3">Thu gọn</span>}
                            </button>
                        )}
                    </div>
                </div>
            </aside>
        </div>
    );
}

export default OrganizerSidebar;
