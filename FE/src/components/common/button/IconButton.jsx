import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, Pencil, Trash2, Lock, Unlock, CheckCircle, XCircle, Copy, RefreshCw } from "lucide-react";

const icons = {
    view: Eye,
    edit: Pencil,
    delete: Trash2,
    copy: Copy,
    lock: Lock,
    unlock: Unlock,
    approve: CheckCircle,
    reject: XCircle,
    refresh: RefreshCw,
};

const variants = {
    view: "bg-[#eff6ff] text-[#2563eb] hover:bg-[#2563eb]",
    edit: "bg-emerald-50 text-emerald-600 hover:bg-emerald-600",
    delete: "bg-red-50 text-red-600 hover:bg-red-600",
    copy: "bg-[#eff6ff] text-[#2563eb] hover:bg-[#2563eb]",
    lock: "bg-amber-50 text-amber-600 hover:bg-amber-600",
    unlock: "bg-emerald-50 text-emerald-600 hover:bg-emerald-600",
    approve: "bg-emerald-50 text-emerald-600 hover:bg-emerald-600",
    reject: "bg-red-50 text-red-600 hover:bg-red-600",
    refresh: "bg-[#eff6ff] text-[#2563eb] hover:bg-[#2563eb]",
};

function IconButton({
    icon = "view",
    variant = "view",
    title = "",
    onClick,
    size = 18,
    disabled = false,
    color,
    hoverColor,
    bgColor,
    hoverBgColor,
    className = "",
}) {
    const Icon = icons[icon] || Eye;
    const buttonRef = useRef(null);
    const [tooltipPos, setTooltipPos] = useState(null);

    const colorStyle = {
        color,
        backgroundColor: bgColor,
    };

    const hoverStyle = {
        "--icon-hover-color": hoverColor || "#ffffff",
        "--icon-hover-bg": hoverBgColor,
    };

    // Tooltip duoc render qua portal ra body de khong bi container bang
    // (overflow-x-auto / overflow-hidden) cat mat khi nam sat mep bang.
    const showTooltip = () => {
        if (!title || !buttonRef.current) return;
        const rect = buttonRef.current.getBoundingClientRect();
        setTooltipPos({
            left: rect.left + rect.width / 2,
            top: rect.top - 8,
        });
    };

    const hideTooltip = () => setTooltipPos(null);

    return (
        <>
            <button
                ref={buttonRef}
                type="button"
                onClick={onClick}
                onMouseEnter={showTooltip}
                onMouseLeave={hideTooltip}
                onFocus={showTooltip}
                onBlur={hideTooltip}
                aria-label={title || icon}
                disabled={disabled}
                title={undefined}
                style={{
                    ...colorStyle,
                    ...hoverStyle,
                }}
                className={`group relative inline-flex h-8 w-8 shrink-0
                items-center justify-center rounded-full
                transition-colors duration-200
                ${!color && !bgColor ? variants[variant] || variants.view : ""}
                hover:[color:var(--icon-hover-color)]
                ${hoverBgColor ? "hover:[background-color:var(--icon-hover-bg)]" : ""}
                disabled:cursor-not-allowed disabled:opacity-50
                ${className}`}
            >
                <Icon size={size} strokeWidth={1.8} aria-hidden="true" />
            </button>

            {tooltipPos &&
                createPortal(
                    <span
                        role="tooltip"
                        style={{
                            left: tooltipPos.left,
                            top: tooltipPos.top,
                        }}
                        className="pointer-events-none fixed z-[100] -translate-x-1/2 -translate-y-full
                        whitespace-nowrap rounded-md bg-gray-800 px-2.5 py-1.5 text-xs
                        font-medium text-white shadow-lg"
                    >
                        {title}
                        <span
                            className="absolute left-1/2 top-full -translate-x-1/2 border-4
                            border-transparent border-t-gray-800"
                        />
                    </span>,
                    document.body
                )}
        </>
    );
}

export default IconButton;
