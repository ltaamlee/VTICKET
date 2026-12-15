import { useEffect, useMemo, useState } from "react";
import {
    CalendarDays,
    CircleAlert,
    ClipboardList,
    DollarSign,
    RefreshCw,
    UserRound,
} from "lucide-react";

import DateRangeFilter, { getDefaultDateRange } from "../../../components/common/DateRangeFilter";
import StatCard from "../../../components/common/stats/StatCard";
import { EVENT_STATUS_META, getEventStatusMeta } from "../../../constants/eventStatus";
import { getDashboardData, getRecentActivities } from "../services/dashboardService";
import DashboardPanel, { PanelEmpty, PanelSkeleton } from "../dashboard/DashboardPanel";
import {
    EventStatusChart,
    EventsChart,
    RevenueChart,
} from "../dashboard/DashboardCharts";
import { ActivityItem } from "../dashboard/DashboardFeed";

const currency = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
});

function mapStatusCounts(rows, labels) {
    return (rows || []).map((row) => ({
        status: row.status,
        count: row.count,
        label: labels?.[row.status] || getEventStatusMeta(row.status).label,
    }));
}

function AdminDashboardPage() {
    const [dateRange, setDateRange] = useState(() => getDefaultDateRange(7));
    const [dashboard, setDashboard] = useState(null);
    const [activities, setActivities] = useState([]);
    const [reloadKey, setReloadKey] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const refresh = () => setReloadKey((key) => key + 1);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);

        Promise.all([
            getDashboardData({ startDate: dateRange.startDate, endDate: dateRange.endDate }),
            getRecentActivities({ limit: 5 }),
        ])
            .then(([dataResponse, activityResponse]) => {
                if (cancelled) return;
                setDashboard(dataResponse.data);
                setActivities(activityResponse.data || []);
                setError("");
            })
            .catch((requestError) => {
                if (!cancelled) {
                    setError(requestError.message || "Không thể tải dashboard.");
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [dateRange, reloadKey]);

    const kpis = dashboard?.kpis || {};
    const charts = dashboard?.charts || {};

    const eventStatusData = useMemo(
        () =>
            mapStatusCounts(
                charts.eventStatus,
                Object.fromEntries(
                    Object.entries(EVENT_STATUS_META).map(([key, meta]) => [key, meta.label])
                )
            ),
        [charts.eventStatus]
    );
    const hasEventStatusData = eventStatusData.some((row) => row.count > 0);

    if (loading && !dashboard) {
        return (
            <div className="space-y-6">
                <div className="h-9 w-56 animate-pulse rounded-lg bg-slate-200/70" />
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[0, 1, 2, 3].map((key) => (
                        <div key={key} className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white" />
                    ))}
                </div>
                <div className="grid gap-4 lg:grid-cols-3">
                    <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white lg:col-span-2" />
                    <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white" />
                </div>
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
                <div className="min-w-0 flex-1">
                    <p className="font-semibold">Không tải được dữ liệu</p>
                    <p className="mt-1">{error}</p>
                    <button
                        type="button"
                        onClick={refresh}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
                    >
                        <RefreshCw size={13} /> Thử lại
                    </button>
                </div>
            </div>
        );
    }

    const rangeLabel = `${dateRange.startDate} → ${dateRange.endDate}`;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Tổng quan</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Bức tranh toàn cảnh hoạt động của VTICKET.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <DateRangeFilter value={dateRange} onChange={setDateRange} />
                    <button
                        type="button"
                        onClick={refresh}
                        disabled={loading}
                        title="Làm mới"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:text-blue-600 disabled:opacity-50"
                    >
                        <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                    </button>
                </div>
            </div>

            {error && (
                <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
                    {error}
                </div>
            )}

            {/* KPI Cards */}
            <section aria-label="Chỉ số chính" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    label="Tổng người dùng"
                    value={kpis.users?.total}
                    icon={UserRound}
                    iconBg="bg-blue-600"
                    growth={kpis.users?.growth}
                    loading={loading}
                />
                <StatCard
                    label="Tổng sự kiện"
                    value={kpis.events?.total}
                    icon={CalendarDays}
                    iconBg="bg-violet-600"
                    loading={loading}
                />
                <StatCard
                    label="Tổng đơn hàng"
                    value={kpis.orders?.total}
                    icon={ClipboardList}
                    iconBg="bg-cyan-600"
                    loading={loading}
                />
                <StatCard
                    label="Doanh thu thực tế"
                    value={kpis.revenue?.total}
                    icon={DollarSign}
                    iconBg="bg-emerald-600"
                    formatValue={currency.format}
                    growth={kpis.revenue?.growth}
                    loading={loading}
                />
            </section>

            {/* Analytics */}
            <section className="grid gap-4 lg:grid-cols-3">
                <DashboardPanel
                    className="lg:col-span-2"
                    title="Doanh thu theo ngày"
                    description={`Vé đã thanh toán + đơn bán lại · ${rangeLabel}`}
                    bodyClassName="flex p-4 sm:p-5"
                >
                    {charts.revenueByDay?.length ? (
                        <RevenueChart data={charts.revenueByDay} fill />
                    ) : (
                        <PanelEmpty>Chưa có dữ liệu doanh thu trong khoảng thời gian này.</PanelEmpty>
                    )}
                </DashboardPanel>

                {/* Recent activities */}
                <DashboardPanel title="Hoạt động gần đây" description="Mới nhất trên toàn hệ thống">
                    {loading && !activities.length ? (
                        <PanelSkeleton rows={5} />
                    ) : activities.length ? (
                        <ul className="-mx-2 divide-y divide-slate-100">
                            {activities.map((activity) => (
                                <ActivityItem key={activity.id} activity={activity} />
                            ))}
                        </ul>
                    ) : (
                        <PanelEmpty>Chưa có hoạt động nào.</PanelEmpty>
                    )}
                </DashboardPanel>

                <DashboardPanel
                    className="lg:col-span-2"
                    title="Sự kiện tạo mới theo ngày"
                    description={`Số sự kiện được tạo · ${rangeLabel}`}
                >
                    {charts.eventsByDay?.length ? (
                        <EventsChart data={charts.eventsByDay} height={210} />
                    ) : (
                        <PanelEmpty>Chưa có dữ liệu.</PanelEmpty>
                    )}
                </DashboardPanel>

                <DashboardPanel title="Phân bổ sự kiện" description="Theo trạng thái trên toàn hệ thống">
                    {hasEventStatusData ? (
                        <EventStatusChart data={eventStatusData} height={210} />
                    ) : (
                        <PanelEmpty>Chưa có sự kiện nào.</PanelEmpty>
                    )}
                </DashboardPanel>
            </section>
        </div>
    );
}

export default AdminDashboardPage;
