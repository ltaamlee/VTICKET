import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Download, FileSpreadsheet, FileText, Percent, Ticket, Undo2, Wallet } from "lucide-react";

import StatCard from "../../components/common/stats/StatCard";
import StatsGrid from "../../components/common/stats/StatsGrid";
import PageHeader from "../../components/common/PageHeader";
import DateRangeFilter, { getDefaultDateRange } from "../../components/common/DateRangeFilter";
import Pagination from "../../components/common/Pagination";
import { TableState } from "../../components/common/table/TableState";
import { useTablePagination } from "../../hooks/useTablePagination";
import { RevenueChart } from "../admin/dashboard/DashboardCharts";

import { formatVND } from "../../utils/formatCurrency";

const number = (value) => formatVND(value, false);
const vnd = (value) => formatVND(value);

const TABS = [
    { id: "events", label: "Theo sự kiện" },
    { id: "organizers", label: "Theo Ban tổ chức", adminOnly: true },
];

const th = "px-4 py-2.5 text-xs font-semibold text-slate-500";
const thNum = `${th} text-right`;
const td = "px-4 py-2.5 text-sm text-slate-700";
const tdNum = `${td} text-right tabular-nums`;
const tdStrong = `${tdNum} font-semibold text-slate-900`;
const tf = "px-4 py-3 text-sm font-semibold text-slate-900";
const tfNum = `${tf} text-right tabular-nums`;

function TotalRow({ children }) {
    return <tr className="border-t border-slate-200 bg-slate-50/80">{children}</tr>;
}


export default function RevenueReportView({
    title = "Doanh thu",
    load,
    exportFile = null,
    showOrganizerBreakdown = false,
    eventOptions = [],
    emptyHint = "Chưa có dữ liệu trong khoảng thời gian này.",
}) {
    const [dateRange, setDateRange] = useState(() => getDefaultDateRange(30));
    const [eventId, setEventId] = useState("");
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [tab, setTab] = useState("events");
    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const [exporting, setExporting] = useState("");
    const [exportError, setExportError] = useState("");
    const exportMenuRef = useRef(null);

    useEffect(() => {
        if (!exportMenuOpen) return undefined;
        const handleClickOutside = (event) => {
            if (exportMenuRef.current && !exportMenuRef.current.contains(event.target)) {
                setExportMenuOpen(false);
            }
        };
        const handleEscape = (event) => {
            if (event.key === "Escape") setExportMenuOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [exportMenuOpen]);

    const handleExport = async (format) => {
        if (!exportFile || exporting) return;
        setExportMenuOpen(false);
        setExporting(format);
        setExportError("");
        try {
            await exportFile({ ...dateRange, eventId: eventId || undefined }, format);
        } catch (exportRequestError) {
            setExportError(exportRequestError.message || "Không thể xuất báo cáo.");
        } finally {
            setExporting("");
        }
    };

    const fetchReport = useCallback(() => {
        let cancelled = false;
        setLoading(true);
        load({ ...dateRange, eventId: eventId || undefined })
            .then((response) => {
                if (cancelled) return;
                setReport(response.data);
                setError("");
            })
            .catch((requestError) => {
                if (!cancelled) {
                    setError(requestError.message || "Không thể tải báo cáo doanh thu.");
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [load, dateRange, eventId]);

    useEffect(() => fetchReport(), [fetchReport]);

    const summary = report?.summary || {};
    const reconciliation = report?.reconciliation || {};
    const byEvent = report?.byEvent || [];
    const byOrganizer = report?.byOrganizer || [];
    const revenueByDay = report?.revenueByDay || [];

    const eventTable = useTablePagination(byEvent);
    const organizerTable = useTablePagination(byOrganizer);

    const hasMismatch =
        (reconciliation.ordersMissingCredit || 0) > 0 ||
        (reconciliation.ordersMissingReversal || 0) > 0;

    const visibleTabs = TABS.filter((item) => !item.adminOnly || showOrganizerBreakdown);

    return (
        <div className="space-y-5">
            <div className="flex flex-col gap-3">
                <PageHeader
                    title={title}
                    actions={
                        <>
                            <DateRangeFilter value={dateRange} onChange={setDateRange} />
                            {eventOptions.length > 0 && (
                                <select
                                    value={eventId}
                                    onChange={(event) => setEventId(event.target.value)}
                                    aria-label="Lọc theo sự kiện"
                                    className="min-w-0 max-w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-500"
                                >
                                    <option value="">Tất cả sự kiện</option>
                                    {eventOptions.map((event) => (
                                        <option key={event.id} value={event.id}>
                                            {event.name}
                                        </option>
                                    ))}
                                </select>
                            )}
                            {exportFile && (
                                <div ref={exportMenuRef} className="relative">
                                    <button
                                        type="button"
                                        onClick={() => setExportMenuOpen((open) => !open)}
                                        disabled={Boolean(exporting)}
                                        aria-haspopup="menu"
                                        aria-expanded={exportMenuOpen}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        <Download className="h-4 w-4 text-indigo-600" />
                                        {exporting ? "Đang xuất..." : "Xuất báo cáo"}
                                        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                                    </button>
                                    {exportMenuOpen && (
                                        <div
                                            role="menu"
                                            className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
                                        >
                                            <button
                                                type="button"
                                                role="menuitem"
                                                onClick={() => handleExport("xlsx")}
                                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50"
                                            >
                                                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                                                Excel (.xlsx)
                                            </button>
                                            <button
                                                type="button"
                                                role="menuitem"
                                                onClick={() => handleExport("csv")}
                                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50"
                                            >
                                                <FileText className="h-4 w-4 text-blue-600" />
                                                CSV (.csv)
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    }
                />
            </div>

            {error && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </p>
            )}

            {exportError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {exportError}
                </p>
            )}

            {hasMismatch && !loading && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    <p className="font-medium">Đối soát ví Ban tổ chức</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-5">
                        <li>
                            Tiền đã ghi vào ví BTC: <strong>{vnd(reconciliation.creditedAmount)}</strong>.
                        </li>
                        <li>
                            {number(reconciliation.ordersMissingCredit || 0)} đơn đã thanh toán nhưng chưa ghi có ví BTC
                            (đơn cũ trước khi sửa luồng ghi ví; các đơn mới sẽ tự động ghi khi thanh toán).
                        </li>
                        <li>
                            {number(reconciliation.ordersMissingReversal || 0)} đơn đã hoàn tiền nhưng chưa đảo bút toán ví.
                        </li>
                    </ul>
                </div>
            )}

            {/* 4 KPI chính */}
            <StatsGrid columns={4}>
                <StatCard
                    label="Doanh thu"
                    value={summary.netRevenue}
                    icon={Ticket}
                    iconBg="bg-emerald-600"
                    formatValue={vnd}
                    detail={`${number(summary.ticketsSold || 0)} vé · ${number(summary.paidOrders || 0)} đơn`}
                    loading={loading && !report}
                />
                <StatCard
                    label="Hoàn trả"
                    value={summary.refundedRevenue}
                    icon={Undo2}
                    iconBg="bg-rose-500"
                    formatValue={vnd}
                    detail="Tiền đã trả lại khách"
                    loading={loading && !report}
                />
                <StatCard
                    label="Phí nền tảng"
                    value={summary.totalPlatformFee}
                    icon={Percent}
                    iconBg="bg-violet-600"
                    formatValue={vnd}
                    detail={`Vé gốc ${vnd(summary.orderPlatformFee)} · Bán lại ${vnd(summary.resalePlatformFee)}`}
                    loading={loading && !report}
                />
                <StatCard
                    label="Ban tổ chức nhận"
                    value={summary.organizerRevenue}
                    icon={Wallet}
                    iconBg="bg-blue-600"
                    formatValue={vnd}
                    detail="Đã ghi nhận vào ví"
                    loading={loading && !report}
                />
            </StatsGrid>

            {/* Biểu đồ doanh thu theo ngày */}
            <section className="rounded-xl border border-slate-200 bg-white p-4">
                <h2 className="mb-2 text-sm font-semibold text-slate-900">Doanh thu theo ngày</h2>
                {revenueByDay.length === 0 ? (
                    <p className="py-10 text-center text-sm text-slate-500">{emptyHint}</p>
                ) : (
                    <RevenueChart data={revenueByDay} height={260} />
                )}
            </section>

            {/* Bảng dữ liệu */}
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="flex gap-1 border-b border-slate-200 px-4">
                    {visibleTabs.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => setTab(item.id)}
                            className={`-mb-px border-b-2 px-3 py-2.5 text-sm transition-colors ${
                                tab === item.id
                                    ? "border-indigo-500 font-semibold text-indigo-600"
                                    : "border-transparent text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                {loading && !report ? (
                    <TableState state="loading" title="Đang tải báo cáo..." />
                ) : tab === "events" ? (
                    byEvent.length === 0 ? (
                        <p className="px-4 py-10 text-center text-sm text-slate-500">{emptyHint}</p>
                    ) : (
                        <>
                            <div className="w-full overflow-x-auto">
                                <table className="w-full min-w-[620px] text-left">
                                    <thead className="border-b border-slate-100">
                                        <tr>
                                            <th className={`${th} w-12`}>STT</th>
                                            <th className={th}>Sự kiện</th>
                                            <th className={thNum}>Vé</th>
                                            <th className={thNum}>Doanh thu</th>
                                            <th className={thNum}>BTC nhận</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {eventTable.items.map((row, index) => (
                                            <tr key={row.eventId} className="hover:bg-slate-50/60">
                                                <td className={`${td} text-slate-500`}>
                                                    {eventTable.offset + index + 1}
                                                </td>
                                                <td className={`${td} max-w-[320px] truncate`} title={row.eventName || row.eventId}>
                                                    {row.eventName || row.eventId}
                                                </td>
                                                <td className={`${tdNum} text-slate-600`}>
                                                    {number(row.ticketsSold)}
                                                </td>
                                                <td className={tdStrong}>{vnd(row.netRevenue)}</td>
                                                <td className={`${tdNum} text-blue-700`}>
                                                    {vnd(row.organizerRevenue)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <TotalRow>
                                            <td className={tf} colSpan={2}>Tổng cộng</td>
                                            <td className={tfNum}>{number(summary.ticketsSold || 0)}</td>
                                            <td className={tfNum}>{vnd(summary.netRevenue)}</td>
                                            <td className={`${tfNum} text-blue-700`}>{vnd(summary.organizerRevenue)}</td>
                                        </TotalRow>
                                    </tfoot>
                                </table>
                            </div>
                            <Pagination
                                page={eventTable.page}
                                totalPages={eventTable.totalPages}
                                onPageChange={eventTable.setPage}
                            />
                        </>
                    )
                ) : tab === "organizers" ? (
                    byOrganizer.length === 0 ? (
                        <p className="px-4 py-10 text-center text-sm text-slate-500">{emptyHint}</p>
                    ) : (
                        <>
                            <div className="w-full overflow-x-auto">
                                <table className="w-full min-w-[680px] text-left">
                                    <thead className="border-b border-slate-100">
                                        <tr>
                                            <th className={`${th} w-12`}>STT</th>
                                            <th className={th}>Ban tổ chức</th>
                                            <th className={thNum}>Sự kiện</th>
                                            <th className={thNum}>Vé</th>
                                            <th className={thNum}>Doanh thu</th>
                                            <th className={thNum}>BTC nhận</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {organizerTable.items.map((row, index) => (
                                            <tr key={row.organizerId} className="hover:bg-slate-50/60">
                                                <td className={`${td} text-slate-500`}>
                                                    {organizerTable.offset + index + 1}
                                                </td>
                                                <td className={td}>
                                                    <p className="truncate font-medium text-slate-800">{row.organizerName}</p>
                                                    <p className="truncate text-xs text-slate-500">{row.email}</p>
                                                </td>
                                                <td className={`${tdNum} text-slate-600`}>{number(row.events)}</td>
                                                <td className={`${tdNum} text-slate-600`}>
                                                    {number(row.ticketsSold)}
                                                </td>
                                                <td className={tdStrong}>{vnd(row.netRevenue)}</td>
                                                <td className={`${tdNum} text-blue-700`}>
                                                    {vnd(row.organizerRevenue)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <TotalRow>
                                            <td className={tf} colSpan={2}>Tổng cộng</td>
                                            <td className={tfNum}>—</td>
                                            <td className={tfNum}>{number(summary.ticketsSold || 0)}</td>
                                            <td className={tfNum}>{vnd(summary.netRevenue)}</td>
                                            <td className={`${tfNum} text-blue-700`}>{vnd(summary.organizerRevenue)}</td>
                                        </TotalRow>
                                    </tfoot>
                                </table>
                            </div>
                            <Pagination
                                page={organizerTable.page}
                                totalPages={organizerTable.totalPages}
                                onPageChange={organizerTable.setPage}
                            />
                        </>
                    )
                ) : null}
            </section>
        </div>
    );
}
