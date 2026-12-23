import { useCallback, useState } from "react";
import Header from "../../../../layout/Header";
import Footer from "../../../../layout/Footer";
import ForumSidebar from "./ForumSidebar";
import ForumRightSearch from "./ForumRightSearch";

/**
 * Khung bố cục 3 cột dùng chung cho các trang diễn đàn (danh sách và chi tiết bài viết),
 * đảm bảo bề rộng cột nội dung (max-w-2xl) và trạng thái sidebar luôn đồng nhất.
 */
export default function ForumPageShell({
    onOpenCreate,
    rightSidebar = null,
    children,
}) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
        const saved = localStorage.getItem("vticket_forum_sidebar_open");
        return saved !== null ? saved === "true" : true;
    });

    const handleToggleSidebar = useCallback(() => {
        setIsSidebarOpen((prev) => {
            const next = !prev;
            localStorage.setItem("vticket_forum_sidebar_open", String(next));
            return next;
        });
    }, []);

    return (
        <div className="flex min-h-screen flex-col bg-slate-50">
            <Header />

            <div className="relative flex min-h-[calc(100vh-4rem)] w-full flex-1">
                {!isSidebarOpen && (
                    <button
                        type="button"
                        onClick={handleToggleSidebar}
                        title="Mở thanh điều hướng"
                        aria-label="Mở thanh điều hướng"
                        className="fixed left-3 top-20 z-30 hidden h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200/90 bg-white/90 text-slate-700 shadow-md backdrop-blur-md transition-all hover:bg-slate-100 hover:text-slate-900 active:scale-95 md:flex"
                    >
                        <svg
                            className="h-5 w-5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                        >
                            <line x1="4" y1="8" x2="20" y2="8" />
                            <line x1="4" y1="16" x2="20" y2="16" />
                        </svg>
                    </button>
                )}

                <ForumSidebar
                    isOpen={isSidebarOpen}
                    onToggle={handleToggleSidebar}
                    onOpenCreate={onOpenCreate}
                />

                <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
                    <div className="mx-auto w-full max-w-2xl space-y-4">
                        {children}
                    </div>
                </main>

                {rightSidebar ?? <ForumRightSearch />}
            </div>

            <Footer />
        </div>
    );
}

