import { Outlet, useNavigate, Link } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import OrganizerSidebar from "./OrganizerSidebar";
import NotificationBell from "../../modules/notification/components/NotificationBell";
import { Home, LogOut, ChevronDown } from "lucide-react";

function OrganizerLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    // Desktop: sidebar mở rộng / thu gọn (lưu lựa chọn của người dùng).
    const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
        try {
            return localStorage.getItem("vticket:organizer-sidebar-collapsed") === "1";
        } catch {
            return false;
        }
    });

    const toggleSidebarCollapse = () => {
        setSidebarCollapsed((prev) => {
            const next = !prev;
            try {
                localStorage.setItem("vticket:organizer-sidebar-collapsed", next ? "1" : "0");
            } catch {
                // Bỏ qua khi trình duyệt chặn localStorage.
            }
            return next;
        });
    };
    const [showOrganizerMenu, setShowOrganizerMenu] = useState(false);

    const organizerMenuRef = useRef(null);
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                organizerMenuRef.current &&
                !organizerMenuRef.current.contains(event.target)
            ) {
                setShowOrganizerMenu(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const handleLogout = () => {
        logout();
        setShowOrganizerMenu(false);
        navigate("/login", { replace: true });
    };

    const displayName =
        user?.fullName ||
        user?.username ||
        user?.name ||
        user?.email ||
        "Organizer";

    const avatarText = displayName.charAt(0).toUpperCase();

    return (
        <div className="organizer-shell min-h-screen bg-gray-100">
            <OrganizerSidebar
                sidebarOpen={sidebarOpen}
                setSidebarOpen={setSidebarOpen}
                onLogout={handleLogout}
                collapsed={sidebarCollapsed}
                onToggleCollapse={toggleSidebarCollapse}
            />

            <div className={`min-h-screen transition-[margin] duration-300 ${sidebarCollapsed ? "sm:ml-20" : "sm:ml-64"}`}>
                {/* Header */}
                <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-gray-200 bg-white px-4 shadow-sm sm:px-6 lg:px-8">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 sm:hidden"
                            aria-label="Mở menu"
                        >
                            ☰
                        </button>

                        <div>
                            <h2 className="text-lg font-semibold text-gray-800">
                                Trang ban tổ chức
                            </h2>

                            <p className="hidden text-sm text-gray-500 sm:block">
                                Quản lý sự kiện VTicket
                            </p>
                        </div>
                    </div>

                    {/* Chuông thông báo realtime + Thông tin Organizer */}
                    <div className="flex items-center gap-3">
                        <NotificationBell />

                        <div className="relative" ref={organizerMenuRef}>
                        <button
                            type="button"
                            onClick={() =>
                                setShowOrganizerMenu((prev) => !prev)
                            }
                            className="flex items-center gap-3 rounded-xl p-1.5 transition hover:bg-gray-100"
                        >
                            <div className="hidden text-right sm:block">
                                <p className="text-sm font-semibold text-gray-800">
                                    {displayName}
                                </p>

                                <p className="text-xs text-gray-500">
                                    {user?.role ? "Ban tổ chức" : "Đang tải…"}
                                </p>
                            </div>

                            {user?.avatar ? (
                                <img
                                    src={user.avatar}
                                    alt="Avatar"
                                    className="h-10 w-10 rounded-full object-cover ring-2 ring-indigo-500/20"
                                />
                            ) : (
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 font-bold text-white shadow-sm">
                                    {avatarText}
                                </div>
                            )}

                            <ChevronDown
                                className={`h-4 w-4 text-gray-500 transition-transform ${
                                    showOrganizerMenu ? "rotate-180" : ""
                                }`}
                            />
                        </button>

                        {/* Dropdown Menu */}
                        {showOrganizerMenu && (
                            <div className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-gray-100 bg-white p-2 shadow-xl ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-150">
                                <div className="border-b border-gray-100 px-3 py-2">
                                    <p className="truncate text-sm font-semibold text-gray-900">
                                        {displayName}
                                    </p>

                                    <p className="truncate text-xs text-gray-500">
                                        {user?.email}
                                    </p>
                                </div>

                                <div className="mt-1 space-y-1">
                                    <Link
                                        to="/"
                                        onClick={() =>
                                            setShowOrganizerMenu(false)
                                        }
                                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-blue-50 hover:text-blue-600"
                                    >
                                        <Home className="h-4 w-4 text-blue-500" />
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

                {/* Nội dung trang con */}
                <main className="p-4 sm:p-6 lg:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default OrganizerLayout;
