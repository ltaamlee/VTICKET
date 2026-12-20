const COLUMN_CLASSES = {
    1: "grid-cols-1",
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
    5: "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5",
};

export default function StatsGrid({ columns = 4, gap = "gap-3", className = "", children }) {
    const gridCols = COLUMN_CLASSES[columns] ?? COLUMN_CLASSES[4];

    return (
        <div className={`grid ${gridCols} ${gap} ${className}`}>{children}</div>
    );
}
