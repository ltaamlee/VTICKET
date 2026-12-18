import { ChevronLeft, ChevronRight } from "lucide-react";

function buildPageItems(page, totalPages) {
    // Rut gon danh sach trang: 1 ... (p-1) p (p+1) ... last
    const items = [];
    const push = (value) => {
        if (!items.includes(value)) items.push(value);
    };

    push(1);
    for (let i = page - 1; i <= page + 1; i += 1) {
        if (i > 1 && i < totalPages) push(i);
    }
    if (totalPages > 1) push(totalPages);

    const withEllipsis = [];
    items.forEach((value, index) => {
        if (index > 0 && value - items[index - 1] > 1) {
            withEllipsis.push(`gap-${value}`);
        }
        withEllipsis.push(value);
    });

    return withEllipsis;
}

function Pagination({ page = 1, totalPages = 1, onPageChange }) {
    const safeTotalPages = Math.max(1, totalPages || 1);
    const safePage = Math.min(Math.max(1, page || 1), safeTotalPages);

    const go = (next) => {
        if (next < 1 || next > safeTotalPages || next === safePage) return;
        onPageChange?.(next);
    };

    return (
        <nav
            aria-label="Phân trang"
            className="flex flex-col items-center justify-between gap-3 border-t border-gray-200 px-4 py-3 sm:flex-row sm:px-5 sm:py-4"
        >
            <p className="text-xs text-gray-500 sm:text-sm">
                Trang {safePage} / {safeTotalPages}
            </p>

            <div className="flex items-center gap-1 sm:gap-2">
                <button
                    type="button"
                    aria-label="Trang trước"
                    disabled={safePage <= 1}
                    onClick={() => go(safePage - 1)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-300 px-2 text-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:px-3"
                >
                    <ChevronLeft className="h-4 w-4" />
                    <span className="hidden sm:inline">Trước</span>
                </button>

                <div className="hidden items-center gap-1 sm:flex">
                    {buildPageItems(safePage, safeTotalPages).map((item) =>
                        typeof item === "number" ? (
                            <button
                                key={item}
                                type="button"
                                aria-label={`Trang ${item}`}
                                aria-current={item === safePage ? "page" : undefined}
                                onClick={() => go(item)}
                                className={`h-9 min-w-9 rounded-lg px-2 text-sm font-medium transition ${item === safePage
                                    ? "bg-blue-600 text-white shadow-sm"
                                    : "text-gray-600 hover:bg-gray-100"
                                    }`}
                            >
                                {item}
                            </button>
                        ) : (
                            <span
                                key={item}
                                className="px-1 text-sm text-gray-400"
                                aria-hidden="true"
                            >
                                …
                            </span>
                        )
                    )}
                </div>

                <button
                    type="button"
                    aria-label="Trang sau"
                    disabled={safePage >= safeTotalPages}
                    onClick={() => go(safePage + 1)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-300 px-2 text-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:px-3"
                >
                    <span className="hidden sm:inline">Sau</span>
                    <ChevronRight className="h-4 w-4" />
                </button>
            </div>
        </nav>
    );
}

export default Pagination;
