import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, LoaderCircle, Search } from "lucide-react";

import { getBanks, getCachedBanks } from "../services/bankService";

export default function BankSelect({
    value = "",
    onChange,
    disabled = false,
    placeholder = "Chọn ngân hàng",
    error = false,
}) {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(() => getCachedBanks().length === 0);
    const [banks, setBanks] = useState(() => getCachedBanks());
    const [keyword, setKeyword] = useState("");
    const [activeIndex, setActiveIndex] = useState(0);

    const rootRef = useRef(null);
    const inputRef = useRef(null);
    const listRef = useRef(null);

    useEffect(() => {
        let cancelled = false;

        getBanks()
            .then((list) => {
                if (!cancelled) setBanks(list);
            })
            .catch(() => {
                // Giữ danh sách đang có (cache/local) nếu gọi API lỗi.
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    // Đóng dropdown khi bấm ra ngoài.
    useEffect(() => {
        if (!open) return undefined;

        const onPointerDown = (event) => {
            if (!rootRef.current?.contains(event.target)) setOpen(false);
        };
        const onKey = (event) => {
            if (event.key === "Escape") setOpen(false);
        };

        document.addEventListener("mousedown", onPointerDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onPointerDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    const selected = useMemo(
        () => banks.find((bank) => bank.bin === String(value)) || null,
        [banks, value]
    );

    const filtered = useMemo(() => {
        const term = keyword.trim().toLowerCase();
        if (!term) return banks;

        return banks.filter((bank) =>
            [bank.shortName, bank.name, bank.code, bank.bin]
                .filter(Boolean)
                .some((field) => String(field).toLowerCase().includes(term))
        );
    }, [banks, keyword]);

    useEffect(() => {
        setActiveIndex(0);
    }, [keyword, open]);

    // Cuộn mục đang chọn vào vùng nhìn khi điều hướng bằng bàn phím.
    useEffect(() => {
        if (!open) return;
        const node = listRef.current?.querySelector(`[data-index="${activeIndex}"]`);
        node?.scrollIntoView({ block: "nearest" });
    }, [activeIndex, open]);

    const openDropdown = useCallback(() => {
        if (disabled) return;
        setOpen(true);
        setKeyword("");
        // Đưa focus vào ô tìm kiếm sau khi dropdown render.
        window.setTimeout(() => inputRef.current?.focus(), 0);
    }, [disabled]);

    const handleSelect = (bank) => {
        onChange?.(bank.bin, bank);
        setOpen(false);
        setKeyword("");
    };

    const handleKeyDown = (event) => {
        if (event.key === "ArrowDown") {
            event.preventDefault();
            setActiveIndex((index) => Math.min(index + 1, filtered.length - 1));
            return;
        }
        if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex((index) => Math.max(index - 1, 0));
            return;
        }
        if (event.key === "Enter") {
            event.preventDefault();
            const bank = filtered[activeIndex];
            if (bank) handleSelect(bank);
            return;
        }
        if (event.key === "Tab") setOpen(false);
    };

    return (
        <div ref={rootRef} className="relative">
            <button
                type="button"
                onClick={() => (open ? setOpen(false) : openDropdown())}
                onKeyDown={(event) => {
                    if (event.key === "ArrowDown" || event.key === "Enter") {
                        event.preventDefault();
                        openDropdown();
                    }
                }}
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={open}
                className={`flex w-full items-center gap-2.5 rounded-lg border bg-white px-3 py-2.5 text-left text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-50 ${
                    error ? "border-red-300" : "border-gray-300"
                }`}
            >
                {selected ? (
                    <>
                        <BankLogo bank={selected} className="h-7 w-7" />
                        <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium text-gray-800">
                                {selected.shortName}
                            </span>
                            <span className="block truncate text-[11px] text-gray-500">
                                {selected.name}
                            </span>
                        </span>
                    </>
                ) : (
                    <span className="flex-1 truncate text-gray-400">{placeholder}</span>
                )}

                {loading ? (
                    <LoaderCircle size={16} className="shrink-0 animate-spin text-gray-400" />
                ) : (
                    <ChevronDown size={16} className="shrink-0 text-gray-400" />
                )}
            </button>

            {open && (
                <div className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
                    <div className="relative border-b border-gray-100 p-2">
                        <Search
                            size={15}
                            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                            ref={inputRef}
                            value={keyword}
                            onChange={(event) => setKeyword(event.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Tìm theo tên ngân hàng..."
                            className="w-full rounded-lg border border-gray-200 py-2 pl-8 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <ul
                        ref={listRef}
                        role="listbox"
                        className="max-h-64 overflow-y-auto py-1"
                    >
                        {filtered.length === 0 ? (
                            <li className="px-4 py-6 text-center text-sm text-gray-500">
                                {loading
                                    ? "Đang tải danh sách ngân hàng..."
                                    : "Không tìm thấy ngân hàng phù hợp."}
                            </li>
                        ) : (
                            filtered.map((bank, index) => {
                                const isSelected = bank.bin === String(value);
                                const isActive = index === activeIndex;
                                return (
                                    <li key={`${bank.bin}-${bank.code}`} data-index={index}>
                                        <button
                                            type="button"
                                            role="option"
                                            aria-selected={isSelected}
                                            onMouseEnter={() => setActiveIndex(index)}
                                            onClick={() => handleSelect(bank)}
                                            className={`flex w-full items-center gap-2.5 px-3 py-2 text-left transition ${
                                                isActive ? "bg-blue-50" : "hover:bg-gray-50"
                                            }`}
                                        >
                                            <BankLogo bank={bank} className="h-7 w-7" />
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-sm font-medium text-gray-800">
                                                    {bank.shortName}
                                                </span>
                                                <span className="block truncate text-[11px] text-gray-500">
                                                    {bank.name}
                                                </span>
                                            </span>
                                            {isSelected && (
                                                <Check size={16} className="shrink-0 text-blue-600" />
                                            )}
                                        </button>
                                    </li>
                                );
                            })
                        )}
                    </ul>
                </div>
            )}
        </div>
    );
}

/** Logo ngân hàng kèm fallback chữ cái đầu khi ảnh không tải được. */
export function BankLogo({ bank, className = "h-6 w-6" }) {
    const [broken, setBroken] = useState(false);
    const initial = (bank?.shortName || bank?.code || "?").charAt(0).toUpperCase();

    if (!bank?.logo || broken) {
        return (
            <span
                className={`flex shrink-0 items-center justify-center rounded-md bg-gray-100 text-[11px] font-bold text-gray-500 ${className}`}
                aria-hidden="true"
            >
                {initial}
            </span>
        );
    }

    return (
        <img
            src={bank.logo}
            alt={bank.shortName}
            loading="lazy"
            onError={() => setBroken(true)}
            className={`shrink-0 rounded-md bg-white object-contain ring-1 ring-gray-100 ${className}`}
        />
    );
}
