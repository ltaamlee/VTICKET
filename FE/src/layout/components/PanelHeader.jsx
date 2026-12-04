import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, Home, LogOut } from "lucide-react";

import NotificationBell from "../../modules/notification/components/NotificationBell";
import { useAuth } from "../../contexts/AuthContext";

/**
 * Header panel dùng chung cho Admin / Organizer.
 *
 * Theo Figma (COMPONENT > Header): nền trắng, cao 100px, shadow nhẹ,
 * chuông thông báo + menu người dùng ở bên phải.
 */
export default function PanelHeader({ title, subtitle }) {
    const [open, setOpen] = useState(false);
    const menuRef = useRef(null);
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleLogout = () => {
        logout();
        setOpen(false);
        navigate("/login", { replace: true });
    };

    const displayName =
        user?.fullName ||
        user?.username ||
        user?.name ||
        user?.email ||
        "Người dùng";

    const avatarText = displayName.charAt(0).toUpperCase();

    return (
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-navy-100 bg-white px-4 shadow-[0px_2px_2px_rgba(0,0,0,0.08)] sm:px-6 lg:h-[100px] lg:px-8">
            <div className="flex items-center gap-3">
                <div>
                    <h2 className="font-nav text-lg font-semibold text-navy-600 lg:text-xl">
                        {title}
                    </h2>
                    {subtitle && (
                        <p className="hidden text-sm text-slate-500 sm:block">
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-4">
                <NotificationBell />

                <div className="relative" ref={menuRef}>
                    <button
                        type="button"
                        onClick={() => setOpen((prev) => !prev)}
                        aria-expanded={open}
                        aria-haspopup="menu"
                        className="flex items-center gap-3 rounded-xl p-1.5 transition hover:bg-navy-50"
                    >
                        <div className="hidden text-right sm:block">
                            <p className="text-sm font-semibold text-navy-700">
                                {displayName}
                            </p>
                            <p className="text-xs text-slate-500">
                                {user?.role || "Thành viên"}
                            </p>
                        </div>

                        {user?.avatar ? (
                            <img
                                src={user.avatar}
                                alt="Avatar"
                                className="h-10 w-10 rounded-full object-cover ring-2 ring-navy-200"
                            />
                        ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-navy-600 font-semibold text-white shadow-sm">
                                {avatarText}
                            </div>
                        )}

                        <ChevronDown
                            className={`h-4 w-4 text-slate-500 transition-transform ${
                                open ? "rotate-180" : ""
                            }`}
                        />
                    </button>

                    {open && (
                        <div
                            role="menu"
                            className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-navy-100 bg-white p-2 shadow-xl ring-1 ring-black/5"
                        >
                            <div className="border-b border-navy-100 px-3 py-2">
                                <p className="truncate text-sm font-semibold text-navy-700">
                                    {displayName}
                                </p>
                                <p className="truncate text-xs text-slate-500">
                                    {user?.email}
                                </p>
                            </div>

                            <div className="mt-1 space-y-1">
                                <Link
                                    to="/"
                                    onClick={() => setOpen(false)}
                                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-navy-50 hover:text-navy-600"
                                >
                                    <Home className="h-4 w-4 text-navy-500" />
                                    <span>Về trang chủ</span>
                                </Link>

                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                                >
                                    <LogOut className="h-4 w-4 text-red-500" />
                                    <span>Đăng xuất</span>
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
