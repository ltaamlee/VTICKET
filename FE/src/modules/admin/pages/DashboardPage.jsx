import { useEffect, useState } from "react";
import {
    CircleAlert,
    ClipboardList,
    DollarSign,
    UserRound,
    CalendarDays,
} from "lucide-react";
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import { StatusBadge } from "../../../components/common/badge/Badge";
import { TableStateContent } from "../../../components/common/table/TableState";
import DataCardList, { DataCard } from "../../../components/common/table/DataCardList";
import { EVENT_STATUS_META } from "../../../constants/eventStatus";
import StatCard from "../../../components/common/stats/StatCard";
import Pagination from "../../../components/common/Pagination";
import DateRangeFilter, { getDefaultDateRange } from "../../../components/common/DateRangeFilter";
import { getDashboardData } from "../services/dashboardService";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";

const currency = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
});
const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
});
const compactNumber = new Intl.NumberFormat("vi-VN", {
    notation: "compact",
    maximumFractionDigits: 1,
});

function AdminDashboardPage() {
    const PAGE_SIZE = useDefaultPageSize();
    const [dateRange, setDateRange] = useState(() => getDefaultDateRange(7));
    const [dashboard, setDashboard] = useState(null);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;
        setLoading(true);

        getDashboardData({ page, pageSize: PAGE_SIZE, ...dateRange })
            .then((response) => {
                if (!cancelled) {
                    setDashboard(response.data);
                    setError("");
                }
            })
            .catch((requestError) => {
                if (!cancelled) {
                    setError(
                        requestError.message || "Không thể tải dashboard."
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [page, dateRange, PAGE_SIZE]);

    if (loading && !dashboard) {
        return (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                Đang tải dashboard...
            </div>
        );
    }

    if (error && !dashboard) {
        return (
            <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
            >
                <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                    <p className="font-semibold">Không tải được dữ liệu</p>
                    <p className="mt-1">{error}</p>
                </div>
            </div>
        );
    }

    const stats = dashboard?.statistics || {};
    const revenueByDay = dashboard?.revenueByDay || [];
    const recentEvents = dashboard?.recentEvents || [];
    const totalPages = dashboard?.pagination?.totalPages || 1;

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Tổng quan
                    </h1>
                </div>
                <DateRangeFilter
                    value={dateRange}
                    onChange={(nextRange) => {
                        setPage(1);
                        setDateRange(nextRange);
                    }}
                />
            </div>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    label="Doanh thu theo kỳ"
                    value={stats.totalRevenue ?? 0}
                    detail={`${dateRange.startDate} → ${dateRange.endDate}`}
                    icon={DollarSign}
                    bg="bg-white"
                    iconBg="bg-emerald-600"
                    formatValue={currency.format}
                    loading={loading}
                />
                <StatCard
                    label="Người dùng"
                    value={stats.totalUsers ?? 0}
                    detail="Tài khoản trên hệ thống"
                    icon={UserRound}
                    bg="bg-white"
                    iconBg="bg-navy-600"
                    loading={loading}
                />
                <StatCard
                    label="Sự kiện"
                    value={stats.totalEvents ?? 0}
                    detail="Tất cả trạng thái"
                    icon={CalendarDays}
                    bg="bg-white"
                    iconBg="bg-violet-600"
                    loading={loading}
                />
                <StatCard
                    label="Đơn hàng theo kỳ"
                    value={stats.totalOrders ?? 0}
                    detail={`${dateRange.startDate} → ${dateRange.endDate}`}
                    icon={ClipboardList}
                    bg="bg-white"
                    iconBg="bg-amber-600"
                    loading={loading}
                />
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5">
                    <h2 className="font-semibold text-slate-900">
                        Biểu đồ doanh thu ({dateRange.startDate} → {dateRange.endDate})
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Tổng hợp từ các giao dịch thanh toán thành công.
                    </p>
                </div>
                {revenueByDay.length ? (
                    <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                                data={revenueByDay}
                                margin={{ top: 8, right: 12, left: 8, bottom: 0 }}
                            >
                                <defs>
                                    <linearGradient
                                        id="adminRevenue"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="0%"
                                            stopColor="#10b981"
                                            stopOpacity={0.22}
                                        />
                                        <stop
                                            offset="95%"
                                            stopColor="#10b981"
                                            stopOpacity={0}
                                        />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid
                                    stroke="#e2e8f0"
                                    vertical={false}
                                    strokeDasharray="4 4"
                                />
                                <XAxis
                                    dataKey="date"
                                    tickFormatter={(value) =>
                                        dateFormatter.format(new Date(`${value}T00:00:00`))
                                    }
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fill: "#64748b", fontSize: 12 }}
                                />
                                <YAxis
                                    tickFormatter={(value) =>
                                        compactNumber.format(value)
                                    }
                                    tickLine={false}
                                    axisLine={false}
                                    width={42}
                                    tick={{ fill: "#64748b", fontSize: 12 }}
                                />
                                <Tooltip
                                    formatter={(value) => [
                                        currency.format(Number(value)),
                                        "Doanh thu",
                                    ]}
                                    labelFormatter={(value) =>
                                        dateFormatter.format(
                                            new Date(`${value}T00:00:00`)
                                        )
                                    }
                                />
                                <Area
                                    type="monotone"
                                    dataKey="revenue"
                                    stroke="#10b981"
                                    strokeWidth={2.5}
                                    fill="url(#adminRevenue)"
                                    isAnimationActive={false}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                ) : (
                    <p className="py-12 text-center text-sm text-slate-500">
                        Chưa có dữ liệu doanh thu trong khoảng thời gian này.
                    </p>
                )}
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 px-5 py-4">
                    <h2 className="font-semibold text-slate-900">
                        Sự kiện mới nhất
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Các sự kiện mới được tạo trên hệ thống.
                    </p>
                </div>
                <DataCardList
                    items={recentEvents}
                    emptyTitle="Chưa có sự kiện"
                    emptyDescription="Các sự kiện mới tạo sẽ xuất hiện tại đây."
                    className="p-4"
                    renderItem={(event, index) => (
                        <DataCard
                            key={event.id}
                            index={(page - 1) * PAGE_SIZE + index + 1}
                            title={event.name}
                            subtitle={
                                event.organizer?.profile?.fullName ||
                                event.organizer?.email ||
                                "—"
                            }
                            badges={
                                <StatusBadge
                                    status={event.status}
                                    meta={EVENT_STATUS_META}
                                    size="md"
                                />
                            }
                            fields={[
                                {
                                    key: "startAt",
                                    label: "Ngày diễn ra",
                                    value: event.startAt
                                        ? new Date(event.startAt).toLocaleDateString("vi-VN")
                                        : "—",
                                },
                                {
                                    key: "tickets",
                                    label: "Vé",
                                    value: event._count?.tickets ?? 0,
                                },
                            ]}
                        />
                    )}
                />

                <div className="hidden w-full min-w-0 overflow-x-auto md:block">
                    <table className="admin-table w-full min-w-[620px] table-fixed text-left text-sm text-gray-900">
                        <thead className="text-xs">
                            <tr>
                                <th className="w-12 px-3 py-3 sm:px-4">STT</th>
                                <th className="px-3 py-3 sm:px-4">Sự kiện</th>
                                <th className="hidden px-3 py-3 md:table-cell md:w-48 md:px-4">Ban tổ chức</th>
                                <th className="hidden w-28 px-3 py-3 sm:table-cell sm:px-4">Ngày diễn ra</th>
                                <th className="hidden w-16 px-3 py-3 lg:table-cell lg:px-4">Vé</th>
                                <th className="w-28 px-3 py-3 sm:px-4">Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {recentEvents.length ? (
                                recentEvents.map((event, index) => (
                                    <tr key={event.id} className="hover:bg-slate-50">
                                        <td className="px-3 py-4 text-slate-500 sm:px-4">
                                            {(page - 1) * PAGE_SIZE + index + 1}
                                        </td>
                                        <td className="truncate px-3 py-4 font-medium text-slate-800 sm:px-4" title={event.name}>
                                            {event.name}
                                        </td>
                                        <td className="hidden truncate px-3 py-4 text-slate-600 md:table-cell md:px-4">
                                            {event.organizer?.profile?.fullName ||
                                                event.organizer?.email ||
                                                "—"}
                                        </td>
                                        <td className="hidden px-3 py-4 text-slate-600 sm:table-cell sm:px-4">
                                            {event.startAt
                                                ? new Date(
                                                    event.startAt
                                                ).toLocaleDateString("vi-VN")
                                                : "—"}
                                        </td>
                                        <td className="hidden px-3 py-4 text-slate-600 lg:table-cell lg:px-4">
                                            {event._count?.tickets ?? 0}
                                        </td>
                                        <td className="px-3 py-4 sm:px-4">
                                            <StatusBadge
                                                status={event.status}
                                                meta={EVENT_STATUS_META}
                                                size="md"
                                            />
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-5 py-12 text-center text-slate-500"
                                    >
                                        <TableStateContent
                                            state="empty"
                                            title="Chưa có sự kiện"
                                            description="Các sự kiện mới tạo sẽ xuất hiện tại đây."
                                        />
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <Pagination
                    page={page}
                    totalPages={totalPages}
                    onPageChange={(nextPage) => {
                        setLoading(true);
                        setPage(nextPage);
                    }}
                />
            </section>
        </div>
    );
}

export default AdminDashboardPage;
