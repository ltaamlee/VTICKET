const MIN_CARD_WIDTH = 170;

export default function StatsGrid({ columns = 4, gap = "gap-3", className = "", children }) {
    const count = Math.max(1, Number(columns) || 1);

    return (
        <div className={`w-full min-w-0 overflow-x-auto ${className}`}>
            <div
                className={`grid grid-flow-col auto-cols-fr ${gap}`}
                style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`, minWidth: count * MIN_CARD_WIDTH }}
            >
                {children}
            </div>
        </div>
    );
}
