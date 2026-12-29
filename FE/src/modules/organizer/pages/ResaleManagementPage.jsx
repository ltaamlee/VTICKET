import { useCallback, useEffect, useMemo, useState } from "react";
import {
    AlertCircle,
    Archive,
    CheckCircle2,
    Clock3,
    LayoutList,
    RotateCcw,
    Ticket,
} from "lucide-react";

import { Badge } from "../../../components/common/badge/Badge";
import { Alert } from "../../../components/common/Arlet";
import { DetailField, DetailSection } from "../../../components/common/detail/DetailSection";
import Button from "../../../components/common/button/Button";
import DetailPanel from "../../../components/common/form/DetailPanel";
import Pagination from "../../../components/common/Pagination";
import SearchInput from "../../../components/common/toolbar/SearchInput";
import SelectFilter from "../../../components/common/toolbar/SelectFilter";
import StatCard from "../../../components/common/stats/StatCard";
import StatsGrid from "../../../components/common/stats/StatsGrid";
import Toolbar from "../../../components/common/toolbar/Toolbar";
import ResaleTable, {
    ResaleStatusFilter,
    formatResaleMoney,
} from "../../resale/components/ResaleTable";
import {
    getOrganizerResaleFilters,
    getOrganizerResaleListing,
    getOrganizerResaleListings,
    getOrganizerResaleOverview,
} from "../services/organizerResaleService";
import { getResaleStatus } from "../../resale/constants/resaleConstants";
import { ORDER_STATUS_META } from "../../../constants/orderStatus";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";

const DEFAULT_FILTERS = {
    keyword: "",
    status: "",
    eventId: "",
    ticketTypeId: "",
    minPrice: "",
    maxPrice: "",
    fromDate: "",
    toDate: "",
    sortBy: "createdAt",
    sortOrder: "desc",
};

function formatDate(value) {
    if (!value) return <span className="text-gray-500">Không có</span>;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return <span className="text-gray-500">Không có</span>;
    return new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(date);
}

function missing(value, label = "Không có") {
    return value ? value : <span className="text-gray-500">{label}</span>;
}

function resaleOrderStatusBadge(status) {
    const meta = ORDER_STATUS_META[status];
    return meta ? (
        <Badge tone={meta.tone} variant="soft" size="sm" rounded="md">{meta.label}</Badge>
    ) : <Badge tone="neutral" variant="soft" size="sm" rounded="md">Chờ thanh toán</Badge>;
}

function ResaleDetailModal({ id, onClose }) {
    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");
        getOrganizerResaleListing(id)
            .then((res) => {
                if (active) setDetail(res?.data || null);
            })
            .catch((err) => {
                if (active) setError(err.message || "Không thể tải chi tiết tin đăng");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [id]);

    const ticket = detail?.ticket || {};
    const event = ticket.event || {};
    const seller = detail?.seller || {};
    const buyer = detail?.buyer || {};
    const order = detail?.order || {};

    return (
        <DetailPanel
            icon={Ticket}
            title="Chi tiết tin bán lại"
            size="xl"
            onClose={onClose}
            footer={
                <Button variant="secondary" onClick={onClose}>
                    Đóng
                </Button>
            }
        >
            {loading ? (
                <div className="flex h-64 items-center justify-center gap-2 text-sm text-gray-500">
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                    Đang tải chi tiết...
                </div>
            ) : error || !detail ? (
                <div className="flex h-64 flex-col items-center justify-center gap-3 text-center text-sm text-rose-600">
                    <AlertCircle className="h-8 w-8" />
                    {error}
                </div>
            ) : (
                <div className="space-y-1">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-200 pb-4">
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge tone={getResaleStatus(detail.status).tone} variant="soft" size="sm" rounded="md">
                                    {getResaleStatus(detail.status).label}
                                </Badge>
                                <span className="font-mono text-xs text-gray-500">{detail.id || id}</span>
                            </div>
                            <h3 className="mt-2 break-words text-base font-semibold text-gray-900">
                                {missing(event.name, "Sự kiện không xác định")}
                            </h3>
                        </div>
                        <div className="shrink-0 text-right">
                            <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Giá bán lại</p>
                            <p className="mt-0.5 text-lg font-semibold text-gray-900">
                                {formatResaleMoney(detail.price)}
                            </p>
                        </div>
                    </div>

                    <DetailSection variant="plain" title="Thông tin vé">
                        <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
                            <DetailField label="Mã vé" mono>{missing(ticket.ticketCode)}</DetailField>
                            <DetailField label="Loại vé">{missing(ticket.ticketType?.name)}</DetailField>
                            <DetailField label="Khu vực">{missing(ticket.seat?.zone?.name || ticket.ticketType?.zone?.name)}</DetailField>
                            <DetailField label="Ghế">
                                {ticket.seat ? `${ticket.seat.rowLabel}${ticket.seat.seatNumber}` : missing(null)}
                            </DetailField>
                            <DetailField label="Suất diễn">
                                {ticket.ticketType?.session ? formatDate(ticket.ticketType.session.startAt) : missing(null)}
                            </DetailField>
                        </dl>
                    </DetailSection>

                    <DetailSection variant="plain" title="Sự kiện & Ban tổ chức">
                        <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
                            <DetailField label="Địa điểm">{missing(event.location)}</DetailField>
                            <DetailField label="Bắt đầu">{formatDate(event.startAt)}</DetailField>
                            <DetailField label="Kết thúc">{formatDate(event.endAt)}</DetailField>
                        </dl>
                    </DetailSection>

                    <DetailSection variant="plain" title="Người bán / người mua">
                        <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
                            <dl className="space-y-3">
                                <DetailField label="Người bán">{missing(seller.profile?.fullName || seller.username)}</DetailField>
                                <DetailField label="Email người bán">{missing(seller.email)}</DetailField>
                            </dl>
                            <dl className="space-y-3">
                                {buyer.id || buyer.email ? (
                                    <>
                                        <DetailField label="Người mua">{missing(buyer.profile?.fullName || buyer.username)}</DetailField>
                                        <DetailField label="Email người mua">{missing(buyer.email)}</DetailField>
                                    </>
                                ) : (
                                    <DetailField label="Người mua">
                                        <span className="text-gray-500">Chưa có người mua</span>
                                    </DetailField>
                                )}
                            </dl>
                        </div>
                    </DetailSection>

                    {(detail.buyerId || detail.status === "EXPIRED" || detail.status === "CANCELLED") && (
                        <DetailSection variant="plain" title="Giao dịch resale">
                            <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
                                <DetailField label="Mã đơn" mono>{missing(order.orderCode)}</DetailField>
                                <DetailField label="Trạng thái">{resaleOrderStatusBadge(order.status)}</DetailField>
                                <DetailField label="Tổng tiền">{formatResaleMoney(order.totalAmount)}</DetailField>
                                <DetailField label="Phương thức">{missing(order.method)}</DetailField>
                                <DetailField label="Tham chiếu" mono>{missing(order.transactionRef)}</DetailField>
                                <DetailField label="Đặt hàng lúc">{formatDate(order.createdAt)}</DetailField>
                                <DetailField label="Thanh toán lúc">
                                    {order.paidAt ? formatDate(order.paidAt) : <span className="text-gray-500">Chưa thanh toán</span>}
                                </DetailField>
                            </dl>
                        </DetailSection>
                    )}
                </div>
            )}
        </DetailPanel>
    );
}

export default function OrganizerResaleManagementPage() {
    const PAGE_SIZE = useDefaultPageSize();
    const [filters, setFilters] = useState(DEFAULT_FILTERS);
    const [page, setPage] = useState(1);
    const [listings, setListings] = useState([]);
    const [events, setEvents] = useState([]);
    const [ticketTypes, setTicketTypes] = useState([]);
    const [overview, setOverview] = useState(null);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        total: 0,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [detailId, setDetailId] = useState(null);

    const query = useMemo(() => ({ page, pageSize: PAGE_SIZE, ...filters }), [page, PAGE_SIZE, filters]);

    const loadMeta = useCallback(async () => {
        try {
            const [overviewRes, filtersRes] = await Promise.all([
                getOrganizerResaleOverview(),
                getOrganizerResaleFilters(),
            ]);
            setOverview(overviewRes?.data || null);
            setEvents(filtersRes?.data?.events || []);
            setTicketTypes(filtersRes?.data?.ticketTypes || []);
        } catch (err) {
            setError(err.message || "Không thể tải dữ liệu resale");
        }
    }, []);

    const loadListings = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const res = await getOrganizerResaleListings(query);
            const result = res?.data || {};
            setListings(result.listings || []);
            setPagination(
                result.pagination || {
                    currentPage: page,
                    totalPages: 1,
                    total: (result.listings || []).length,
                },
            );
        } catch (err) {
            setError(err.message || "Không thể tải danh sách tin resale");
            setListings([]);
        } finally {
            setLoading(false);
        }
    }, [query, page]);

    useEffect(() => {
        loadMeta();
    }, [loadMeta]);

    useEffect(() => {
        loadListings();
    }, [loadListings]);

    const refresh = () => {
        loadMeta();
        loadListings();
    };

    const setFilter = (key, value) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
        setPage(1);
    };

    const resetFilters = () => {
        setFilters(DEFAULT_FILTERS);
        setPage(1);
    };

    const kpis = [
        { label: "Tổng tin", value: overview?.total || 0, icon: LayoutList, iconBg: "bg-slate-600" },
        { label: "Đang bán", value: overview?.available || 0, icon: Ticket, iconBg: "bg-emerald-600" },
        { label: "Đã bán", value: overview?.sold || 0, icon: CheckCircle2, iconBg: "bg-blue-600" },
        {
            label: "Giao dịch thành công",
            value: overview?.successfulTransactions || 0,
            icon: CheckCircle2,
            iconBg: "bg-indigo-600",
        },
    ];

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Quản lý Resale</h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Theo dõi tin bán lại và giao dịch của các sự kiện bạn tổ chức.
                    </p>
                </div>
                <Button variant="secondary" onClick={refresh} disabled={loading}>
                    <RotateCcw size={16} className={loading ? "animate-spin" : ""} />
                    Tải lại
                </Button>
            </div>

            {error && (
                <Alert variant="error">{error}</Alert>
            )}

            <StatsGrid columns={4} aria-label="Chỉ số resale">
                {kpis.map((kpi) => (
                    <StatCard
                        key={kpi.label}
                        label={kpi.label}
                        value={typeof kpi.value === "number" ? kpi.value : 0}
                        icon={kpi.icon}
                        iconBg={kpi.iconBg}
                        formatValue={typeof kpi.value === "string" ? () => kpi.value : undefined}
                        loading={loading && !overview}
                    />
                ))}
            </StatsGrid>

            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                <Toolbar
                    onReset={resetFilters}
                    activeAdvancedCount={[filters.status, filters.eventId].filter(Boolean).length}
                    advanced={
                        <>
                            <ResaleStatusFilter
                                value={filters.status}
                                onChange={(value) => setFilter("status", value)}
                            />
                            <SelectFilter
                                value={filters.eventId}
                                onChange={(value) => setFilter("eventId", value)}
                                placeholder="Tất cả sự kiện"
                                options={events.map((event) => ({ value: event.id, label: event.name }))}
                            />
                        </>
                    }
                >
                    <div className="min-w-0 flex-1">
                        <SearchInput
                            value={filters.keyword}
                            onChange={(value) => setFilter("keyword", value)}
                            placeholder="Tìm sự kiện, mã vé, người bán..."
                        />
                    </div>
                </Toolbar>

                <ResaleTable
                    listings={listings}
                    loading={loading}
                    page={pagination.currentPage}
                    pageSize={PAGE_SIZE}
                    onView={setDetailId}
                />

                <Pagination
                    page={pagination.currentPage}
                    totalPages={pagination.totalPages}
                    onPageChange={setPage}
                />
            </section>

            {detailId && <ResaleDetailModal id={detailId} onClose={() => setDetailId(null)} />}
        </div>
    );
}
