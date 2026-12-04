import { NavLink } from "react-router-dom";
import {
    LayoutDashboard,
    CalendarDays,
    Ticket,
    UserRound,
    Tag,
    Settings,
    LogOut,
    MessagesSquare,
    ClipboardList,
} from "lucide-react";

import BrandLogo from "../../components/brand/BrandLogo";

/**
 * Side menu dựng lại theo thiết kế Figma (COMPONENT > Side Menu / Nav Item).
 *
 * - Sidebar rộng 240px.
 * - Nền trắng, shadow đổ bóng sang phải.
 * - Nav item cao 44px, bo góc 12px, icon 20px + chữ Montserrat 14px.
 * - Trạng thái active: nền navy #244c87, chữ kem #f1e0c6.
 */

const adminItems = [
    { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
    { label: "Quản lý người dùng", path: "/admin/users", icon: UserRound },
    { label: "Quản lý danh mục", path: "/admin/categories", icon: Tag },
    { label: "Quản lý sự kiện", path: "/admin/events", icon: CalendarDays },
    { label: "Quản lý diễn đàn", path: "/admin/forum", icon: MessagesSquare },
    { label: "Quản lý hệ thống", path: "/admin/system", icon: Settings },
];

const organizerItems = [
    { label: "Dashboard", path: "/organizer/dashboard", icon: LayoutDashboard },
    { label: "Quản lý sự kiện", path: "/organizer/events", icon: CalendarDays },
    { label: "Quản lý vé", path: "/organizer/tickets", icon: Ticket },
    { label: "Quản lý check-in", path: "/organizer/check-in", icon: ClipboardList },
];

function NavItem({ item, onNavigate }) {
    const Icon = item.icon;

    return (
        <NavLink
            to={item.path}
            onClick={onNavigate}
            className={({ isActive }) =>
                `flex h-[44px] w-full items-center gap-2.5 rounded-[12px] px-3 py-2 font-nav text-sm font-medium transition-colors duration-200 ${
                    isActive
                        ? "bg-navy-600 text-cream-300"
                        : "bg-white text-navy-600 hover:bg-navy-50"
                }`
            }
        >
            {({ isActive }) => (
                <>
                    <Icon
                        className={`h-[20px] w-[20px] shrink-0 ${
                            isActive ? "text-cream-300" : "text-navy-600"
                        }`}
                        strokeWidth={2}
                        aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                </>
            )}
        </NavLink>
    );
}

export default function SideMenu({
    variant = "admin",
    sidebarOpen,
    setSidebarOpen,
    onLogout,
    profilePath,
}) {
    const items = variant === "organizer" ? organizerItems : adminItems;

    return (
        <div>
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/50 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Nút mở sidebar trên mobile */}
            <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Mở sidebar"
                aria-controls="app-sidebar"
                aria-expanded={sidebarOpen}
                className="fixed left-4 top-4 z-30 rounded-lg border border-navy-100 bg-white p-2 text-navy-600 shadow-sm lg:hidden"
            >
                <svg
                    className="h-6 w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                >
                    <path strokeLinecap="round" d="M5 7h14M5 12h14M5 17h10" />
                </svg>
            </button>

            <aside
                id="app-sidebar"
                aria-label={`Sidebar ${
                    variant === "organizer" ? "ban tổ chức" : "quản trị"
                }`}
                className={`fixed left-0 top-0 z-50 h-screen w-[240px] max-w-[85vw] border-r border-navy-100 bg-white shadow-[2px_0px_2px_rgba(0,0,0,0.25)] transition-transform duration-300 lg:w-[240px] lg:max-w-none lg:translate-x-0 ${
                    sidebarOpen ? "translate-x-0" : "-translate-x-full"
                }`}
            >
                <div className="flex h-full flex-col items-center gap-4 overflow-y-auto px-[10px] py-4">
                    {/* Logo + tên thương hiệu */}
                    <div className="flex w-full items-center px-2 py-1">
                        <BrandLogo className="shrink-0" />
                    </div>

                    {/* Menu */}
                    <ul className="flex w-full flex-1 flex-col gap-2">
                        {items.map((item) => (
                            <li key={item.path}>
                                <NavItem
                                    item={item}
                                    onNavigate={() => setSidebarOpen(false)}
                                />
                            </li>
                        ))}

                        <li>
                            <NavLink
                                to={profilePath}
                                onClick={() => setSidebarOpen(false)}
                                className={({ isActive }) =>
                                    `flex h-[44px] w-full items-center gap-2.5 rounded-[12px] px-3 py-2 font-nav text-sm font-medium transition-colors duration-200 ${
                                        isActive
                                            ? "bg-navy-600 text-cream-300"
                                            : "bg-white text-navy-600 hover:bg-navy-50"
                                    }`
                                }
                            >
                                <UserRound
                                    className="h-[20px] w-[20px] shrink-0 text-navy-600"
                                    strokeWidth={2}
                                    aria-hidden="true"
                                />
                                <span className="truncate">Hồ sơ cá nhân</span>
                            </NavLink>
                        </li>

                        <li>
                            <button
                                type="button"
                                onClick={onLogout}
                                className="flex h-[44px] w-full items-center gap-2.5 rounded-[12px] bg-white px-3 py-2 font-nav text-sm font-medium text-navy-600 transition-colors duration-200 hover:bg-navy-50"
                            >
                                <LogOut
                                    className="h-[20px] w-[20px] shrink-0 text-navy-600"
                                    strokeWidth={2}
                                    aria-hidden="true"
                                />
                                <span>Đăng xuất</span>
                            </button>
                        </li>
                    </ul>
                </div>
            </aside>
        </div>
    );
}
