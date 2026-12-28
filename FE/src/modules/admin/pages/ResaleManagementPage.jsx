import { useCallback, useEffect, useMemo, useState } from "react";
import {
    AlertCircle,
    BadgeCheck,
    CheckCircle2,
    CircleDollarSign,
    Clock,
    LayoutList,
    RotateCcw,
    Save,
    Settings2,
    SlidersHorizontal,
    Ticket,
} from "lucide-react";

import { Badge } from "../../../components/common/badge/Badge";
import { DetailField, DetailSection } from "../../../components/common/detail/DetailSection";
import Button from "../../../components/common/button/Button";
import PageHeader from "../../../components/common/PageHeader";
import ConfirmModal from "../../../components/common/ConfirmModal";
import IconButton from "../../../components/common/button/IconButton";
import StatCard from "../../../components/common/stats/StatCard";
import StatsGrid from "../../../components/common/stats/StatsGrid";
import Toolbar from "../../../components/common/toolbar/Toolbar";
import DetailPanel from "../../../components/common/form/DetailPanel";
import Pagination from "../../../components/common/Pagination";
import SearchInput from "../../../components/common/toolbar/SearchInput";
import SelectFilter from "../../../components/common/toolbar/SelectFilter";
import { getSetting, updateSettings } from "../services/systemService";
import {
    getAdminResaleFilters,
    getAdminResaleListing,
    getAdminResaleListings,
    getAdminResaleOverview,
    hideAdminResaleListing,
    restoreAdminResaleListing,
} from "../services/adminResaleService";
import ResaleTable, {
    ResaleStatusFilter,
    formatResaleMoney,
} from "../../resale/components/ResaleTable";
import {
    getResaleStatus,
} from "../../resale/constants/resaleConstants";
import { ORDER_STATUS_META } from "../../../constants/orderStatus";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";

const DEFAULT_SETTINGS = {
    enabled: true,
    allowOrganizerControl: true,
    maxPriceMultiplier: 1.5,
};

const inputClass =
    "w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function formatDate(value) {
    if (!value) return <span className="text-gray-500">Không có</span>;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return <span className="text-gray-500">Không có</span>;
    return new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(date);
}

function resaleStatusBadge(status) {
    if (!status) return <span className="text-sm text-gray-900">Chưa rõ</span>;
    const meta = getResaleStatus(status);
    return (
        <Badge tone={meta.tone} variant="soft" size="sm" rounded="md">
            {meta.label}
        </Badge>
    );
}

function resaleOrderStatusBadge(status) {
    const meta = ORDER_STATUS_META[status];
    return meta ? (
        <Badge tone={meta.tone} variant="soft" size="sm" rounded="md">{meta.label}</Badge>
    ) : <span className="text-sm text-gray-500">Chưa rõ</span>;
}

function missing(value, label = "Không có") {
    return value ? value : <span className="text-gray-500">{label}</span>;
}

function Toggle({ enabled, onChange, disabled, label }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={Boolean(enabled)}
            aria-label={label}
            disabled={disabled}
            onClick={() => onChange(!enabled)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:cursor-not-allowed disabled:opacity-50 ${
                enabled ? "bg-blue-600" : "bg-gray-300"
            }`}
        >
            <span
                className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
                    enabled ? "left-6" : "left-1"
                }`}
            />
        </button>
    );
}

function ResaleDetailDrawer({ id, onClose }) {
    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");
        getAdminResaleListing(id)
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
                    {error || "Không tìm thấy tin đăng"}
                </div>
            ) : (
                <div className="space-y-1">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-200 pb-4">
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                {resaleStatusBadge(detail.status)}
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
                            <DetailField label="Khu vực">{missing(ticket.ticketType?.zone?.name)}</DetailField>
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
                            <DetailField label="Ban tổ chức">
                                {missing(
                                    event.organizer?.organizerProfile?.organizationName ||
                                    event.organizer?.username
                                )}
                            </DetailField>
                            <DetailField label="Bắt đầu">{formatDate(event.startAt)}</DetailField>
                            <DetailField label="Kết thúc">{formatDate(event.endAt)}</DetailField>
                        </dl>
                    </DetailSection>

                    <DetailSection variant="plain" title="Người bán / người mua">
                        <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
                            <dl className="space-y-3">
                                <DetailField label="Người bán">{missing(seller.profile?.fullName || seller.username)}</DetailField>
                                <DetailField label="Email người bán">{missing(seller.email)}</DetailField>
                                <DetailField label="Điện thoại người bán">{missing(seller.profile?.phone)}</DetailField>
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
                                <DetailField label="Thanh toán vào">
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

export default function AdminResalePage() {
    const PAGE_SIZE = useDefaultPageSize();
    const [filters, setFilters] = useState({
        keyword: "",
        status: "",
        eventId: "",
        ticketTypeId: "",
        zoneId: "",
        minPrice: "",
        maxPrice: "",
        fromDate: "",
        toDate: "",
        sortBy: "createdAt",
        sortOrder: "desc",
    });
    const [page, setPage] = useState(1);
    const [listings, setListings] = useState([]);
    const [events, setEvents] = useState([]);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        total: 0,
    });
    const [overview, setOverview] = useState(null);
    const [settings, setSettings] = useState(DEFAULT_SETTINGS);
    const [loading, setLoading] = useState(true);
    const [settingsLoading, setSettingsLoading] = useState(true);
    const [savingSettings, setSavingSettings] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [detailId, setDetailId] = useState(null);
    const [activeAction, setActiveAction] = useState(null);
    const [reason, setReason] = useState("");
    const [actionLoading, setActionLoading] = useState(false);
    const [configTab, setConfigTab] = useState(false);

    const query = useMemo(
        () => ({
            page,
            pageSize: PAGE_SIZE,
            ...filters,
        }),
        [page, filters, PAGE_SIZE],
    );

    const loadListings = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const res = await getAdminResaleListings(query);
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

    const loadMeta = useCallback(async () => {
        try {
            const [overviewRes, filtersRes, settingRes] = await Promise.all([
                getAdminResaleOverview(),
                getAdminResaleFilters(),
                getSetting("resale"),
            ]);

            setOverview(overviewRes.data || null);
            setEvents(filtersRes.data?.events || []);
            setSettings({
                ...DEFAULT_SETTINGS,
                ...(settingRes?.data ?? {}),
            });
        } catch (err) {
            setError(err.message || "Không thể tải dữ liệu quản lý resale");
        } finally {
            setSettingsLoading(false);
        }
    }, []);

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
        setFilters({
            keyword: "",
            status: "",
            eventId: "",
            ticketTypeId: "",
            zoneId: "",
            minPrice: "",
            maxPrice: "",
            fromDate: "",
            toDate: "",
            sortBy: "createdAt",
            sortOrder: "desc",
        });
        setPage(1);
    };

    const handleSaveSettings = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        const multiplier = Number(settings.maxPriceMultiplier);
        if (!Number.isFinite(multiplier) || multiplier < 1 || multiplier > 10) {
            setError("Hệ số giá bán lại tối đa phải từ 1 đến 10.");
            return;
        }

        try {
            setSavingSettings(true);
            const payload = {
                enabled: Boolean(settings.enabled),
                allowOrganizerControl: Boolean(settings.allowOrganizerControl),
                maxPriceMultiplier: multiplier,
            };
            await updateSettings("resale", payload);
            setSettings((prev) => ({ ...prev, ...payload }));
            setSuccess("Đã lưu cấu hình sàn resale.");
            await loadMeta();
        } catch (err) {
            setError(err.message || "Không thể cập nhật cấu hình sàn resale.");
        } finally {
            setSavingSettings(false);
        }
    };

    const openAction = (listing, action) => {
        setActiveAction({ listing, action });
        setReason("");
        setError("");
    };

    const handleAction = async () => {
        if (!activeAction) return;
        if (reason.trim().length < 5) {
            setError("Vui lòng nhập lý do xử lý (tối thiểu 5 ký tự).");
            return;
        }

        try {
            setActionLoading(true);
            setError("");
            const { listing, action } = activeAction;
            const payload = { reason: reason.trim() };

            if (action === "hide") {
                const res = await hideAdminResaleListing(listing.id, payload);
                setSuccess(
                    `Đã ẩn tin đăng (${res?.data?.status || "CANCELLED"}), trả vé về người bán và gửi thông báo.`,
                );
            } else {
                const res = await restoreAdminResaleListing(listing.id, payload);
                setSuccess(
                    `Đã khôi phục tin đăng (${res?.data?.status || "AVAILABLE"}) lên sàn.`,
                );
            }

            setActiveAction(null);
            setDetailId(null);
            await refresh();
        } catch (err) {
            setError(err.message || "Không thể xử lý tin đăng.");
        } finally {
            setActionLoading(false);
        }
    };

    const kpis = [
        { label: "Tổng tin", value: overview?.total ?? 0, icon: LayoutList, iconBg: "bg-slate-600" },
        { label: "Đang bán", value: overview?.available ?? 0, icon: Ticket, iconBg: "bg-emerald-600" },
        { label: "Đã bán", value: overview?.sold ?? 0, icon: CheckCircle2, iconBg: "bg-blue-600" },
        { label: "Hết hiệu lực", value: overview?.expired ?? 0, icon: Clock, iconBg: "bg-rose-600" },
        {
            label: "Doanh thu",
            value: formatResaleMoney(overview?.successfulRevenue || 0),
            icon: CircleDollarSign,
            iconBg: "bg-indigo-600",
        },
    ];

    return (
        <div className="space-y-5">
            <PageHeader
                title="Quản lý sàn vé bán lại"
                description="Theo dõi tin đăng, giao dịch thứ cấp và cấu hình phí sàn trên toàn hệ thống."
                actions={
                    <>
                        <Button
                            variant={configTab ? "primary" : "secondary"}
                            onClick={() => setConfigTab((prev) => !prev)}
                        >
                            <Settings2 size={16} />
                            Cấu hình sàn
                        </Button>
                        <Button variant="secondary" onClick={refresh} disabled={loading}>
                            <RotateCcw size={16} className={loading ? "animate-spin" : ""} />
                            Tải lại
                        </Button>
                    </>
                }
            />

            {error && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    {error}
                </div>
            )}
            {success && (
                <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0" />
                    {success}
                </div>
            )}

            <StatsGrid columns={5} aria-label="Chỉ số resale">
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
            {configTab ? (
                <form onSubmit={handleSaveSettings} className="space-y-4">
                    <DetailSection>
                        <div className="space-y-4">
                            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
                                <div>
                                    <p className="text-sm font-semibold text-gray-900">
                                        Bật/tắt chức năng resale
                                    </p>
                                    <p className="mt-1 text-xs text-gray-500">
                                        Tắt sẽ ngưng đăng bán và mua vé bán lại trên toàn hệ thống.
                                    </p>
                                </div>
                                <Toggle
                                    label="Bật hoặc tắt sàn resale"
                                    enabled={Boolean(settings.enabled)}
                                    onChange={(value) => setSettings((prev) => ({ ...prev, enabled: value }))}
                                    disabled={settingsLoading || savingSettings}
                                />
                            </div>

                            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
                                <div>
                                    <p className="text-sm font-semibold text-gray-900">
                                        Cho ban tổ chức tự cấu hình
                                    </p>
                                    <p className="mt-1 text-xs text-gray-500">
                                        BTC được bật/tắt, đặt hạn chót và giới hạn giá riêng cho từng sự kiện.
                                    </p>
                                </div>
                                <Toggle
                                    label="Cho phép BTC tự cấu hình resale"
                                    enabled={Boolean(settings.allowOrganizerControl)}
                                    onChange={(value) =>
                                        setSettings((prev) => ({
                                            ...prev,
                                            allowOrganizerControl: value,
                                        }))
                                    }
                                    disabled={settingsLoading || savingSettings}
                                />
                            </div>

                            <div className="max-w-sm">
                                <label
                                    htmlFor="maxPriceMultiplier"
                                    className="mb-2 block text-sm font-medium text-gray-700"
                                >
                                    Hệ số giá bán lại tối đa
                                </label>
                                <input
                                    id="maxPriceMultiplier"
                                    type="number"
                                    min="1"
                                    max="10"
                                    step="0.1"
                                    value={settings.maxPriceMultiplier}
                                    onChange={(e) =>
                                        setSettings((prev) => ({
                                            ...prev,
                                            maxPriceMultiplier: e.target.value,
                                        }))
                                    }
                                    className={inputClass}
                                    disabled={settingsLoading || savingSettings}
                                />
                                <p className="mt-2 text-xs text-gray-400">
                                    Giá tối đa = giá gốc × hệ số. Khoảng cho phép: 1–10.
                                </p>
                            </div>
                        </div>
                    </DetailSection>

                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="secondary" onClick={() => setConfigTab(false)}>
                            Đóng
                        </Button>
                        <Button type="submit" variant="primary" disabled={savingSettings || settingsLoading}>
                            {savingSettings ? (
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                            ) : (
                                <Save size={16} />
                            )}
                            Lưu cấu hình
                        </Button>
                    </div>
                </form>
            ) : (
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
                        renderActions={(listing) => (
                            <>
                                {listing.status === "AVAILABLE" && (
                                    <IconButton
                                        icon="reject"
                                        variant="delete"
                                        title="Ẩn tin"
                                        onClick={() => openAction(listing, "hide")}
                                    />
                                )}
                                {listing.status === "CANCELLED" && (
                                    <IconButton
                                        icon="refresh"
                                        variant="refresh"
                                        title="Khôi phục"
                                        onClick={() => openAction(listing, "restore")}
                                    />
                                )}
                            </>
                        )}
                    />

                    <Pagination
                        page={pagination.currentPage}
                        totalPages={pagination.totalPages}
                        onPageChange={setPage}
                    />
                </section>
            )}

            {detailId && (
                <ResaleDetailDrawer id={detailId} onClose={() => setDetailId(null)} onChanged={refresh} />
            )}

            <ConfirmModal
                isOpen={Boolean(activeAction)}
                onClose={() => setActiveAction(null)}
                onConfirm={handleAction}
                title={activeAction?.action === "hide" ? "Ẩn tin bán lại" : "Khôi phục tin bán lại"}
                message={
                    activeAction?.action === "hide"
                        ? "Bạn có chắc muốn ẩn tin đăng này?"
                        : "Bạn có chắc muốn khôi phục tin đăng này?"
                }
                description={
                    activeAction?.action === "hide"
                        ? "Tin sẽ chuyển sang trạng thái bị ẩn, vé được trả về cho người bán và người bán sẽ nhận thông báo kèm lý do."
                        : "Tin sẽ quay lại trạng thái đang bán và vé được giữ lại để bán."
                }
                variant={activeAction?.action === "hide" ? "danger" : "info"}
                confirmText={activeAction?.action === "hide" ? "Ẩn tin" : "Khôi phục"}
                loading={actionLoading}
            >
                <label className="mt-4 block">
                    <span className="mb-1.5 block text-sm font-medium text-gray-700">
                        Lý do xử lý <span className="text-rose-500">*</span>
                    </span>
                    <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        rows={3}
                        placeholder="Nhập lý do để phục vụ đối chiếu..."
                        className={inputClass}
                    />
                    <span className="mt-1 block text-xs text-gray-400">Tối thiểu 5 ký tự.</span>
                </label>
                {activeAction?.listing && (
                    <div className="mt-3 flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        Tin: <span className="font-mono">{activeAction.listing.id}</span>
                    </div>
                )}
            </ConfirmModal>
        </div>
    );
}
