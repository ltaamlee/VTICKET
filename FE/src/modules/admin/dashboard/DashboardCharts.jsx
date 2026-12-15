import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

const currency = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
});
const compactNumber = new Intl.NumberFormat("vi-VN", {
    notation: "compact",
    maximumFractionDigits: 1,
});
const shortDate = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit" });

const axisTick = { fill: "#64748b", fontSize: 12 };
const gridStroke = "#e2e8f0";

const formatDay = (value) => shortDate.format(new Date(`${value}T00:00:00`));

/** Biểu đồ doanh thu theo ngày. `fill` để biểu đồ kéo dãn theo chiều cao panel chứa nó. */
export function RevenueChart({ data, height = 280, fill = false }) {
    return (
        <div
            className={fill ? "h-full min-h-[250px] w-full" : undefined}
            style={fill ? undefined : { height }}
        >
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                    <defs>
                        <linearGradient id="adminRevenue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity={0.22} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid stroke={gridStroke} vertical={false} strokeDasharray="4 4" />
                    <XAxis
                        dataKey="date"
                        tickFormatter={formatDay}
                        tickLine={false}
                        axisLine={false}
                        tick={axisTick}
                        minTickGap={16}
                    />
                    <YAxis
                        tickFormatter={(value) => compactNumber.format(value)}
                        tickLine={false}
                        axisLine={false}
                        width={44}
                        tick={axisTick}
                    />
                    <Tooltip
                        formatter={(value) => [currency.format(Number(value)), "Doanh thu"]}
                        labelFormatter={formatDay}
                    />
                    <Area
                        type="monotone"
                        dataKey="value"
                        stroke="#10b981"
                        strokeWidth={2.5}
                        fill="url(#adminRevenue)"
                        isAnimationActive={false}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}

/** Biểu đồ cột số sự kiện tạo theo ngày. */
export function EventsChart({ data, height = 240 }) {
    return (
        <div style={{ height }}>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                    <CartesianGrid stroke={gridStroke} vertical={false} strokeDasharray="4 4" />
                    <XAxis
                        dataKey="date"
                        tickFormatter={formatDay}
                        tickLine={false}
                        axisLine={false}
                        tick={axisTick}
                        minTickGap={16}
                    />
                    <YAxis
                        allowDecimals={false}
                        tickLine={false}
                        axisLine={false}
                        width={32}
                        tick={axisTick}
                    />
                    <Tooltip
                        formatter={(value) => [`${value} sự kiện`, "Số lượng"]}
                        labelFormatter={formatDay}
                    />
                    <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

const EVENT_STATUS_COLORS = {
    DRAFT: "#94a3b8",
    PENDING: "#f59e0b",
    APPROVED: "#2563eb",
    REJECTED: "#ef4444",
    SUSPENDED: "#f97316",
    CANCELLED: "#64748b",
    COMPLETED: "#10b981",
};

function DonutChart({ data, colors, height = 240 }) {
    return (
        <div style={{ height }}>
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                        data={data}
                        dataKey="count"
                        nameKey="label"
                        innerRadius="52%"
                        outerRadius="78%"
                        paddingAngle={2}
                        isAnimationActive={false}
                    >
                        {data.map((entry) => (
                            <Cell key={entry.status} fill={colors[entry.status] || "#cbd5e1"} />
                        ))}
                    </Pie>
                    <Tooltip formatter={(value, name) => [`${value}`, name]} />
                    <Legend
                        verticalAlign="bottom"
                        iconType="circle"
                        iconSize={8}
                        formatter={(value) => <span className="text-xs text-slate-600">{value}</span>}
                    />
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
}

export function EventStatusChart({ data }) {
    return <DonutChart data={data} colors={EVENT_STATUS_COLORS} />;
}

/** Biểu đồ đường so sánh doanh thu kỳ này với kỳ trước. */
export function RevenueComparisonChart({ data, height = 280 }) {
    return (
        <div style={{ height }}>
            <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                    <CartesianGrid stroke={gridStroke} vertical={false} strokeDasharray="4 4" />
                    <XAxis
                        dataKey="date"
                        tickFormatter={formatDay}
                        tickLine={false}
                        axisLine={false}
                        tick={axisTick}
                        minTickGap={16}
                    />
                    <YAxis
                        tickFormatter={(value) => compactNumber.format(value)}
                        tickLine={false}
                        axisLine={false}
                        width={44}
                        tick={axisTick}
                    />
                    <Tooltip
                        formatter={(value, name) => [currency.format(Number(value)), name]}
                        labelFormatter={formatDay}
                    />
                    <Legend
                        verticalAlign="bottom"
                        iconType="plainline"
                        formatter={(value) => <span className="text-xs text-slate-600">{value}</span>}
                    />
                    <Line
                        type="monotone"
                        dataKey="current"
                        name="Kỳ này"
                        stroke="#2563eb"
                        strokeWidth={2.5}
                        dot={false}
                        isAnimationActive={false}
                    />
                    <Line
                        type="monotone"
                        dataKey="previous"
                        name="Kỳ trước"
                        stroke="#94a3b8"
                        strokeWidth={2}
                        strokeDasharray="5 4"
                        dot={false}
                        isAnimationActive={false}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}

export { EVENT_STATUS_COLORS };
