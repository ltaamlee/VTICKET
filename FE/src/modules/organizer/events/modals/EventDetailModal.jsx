import { useEffect, useState } from "react";
import RichText from "../../../../components/common/editor/RichText";
import { Repeat2, X, CalendarDays, CalendarClock, MapPin, Tag, Clock, FileText, Link, Send, Image as ImageIcon, ClipboardCheck, Armchair, Users, Mail, Phone, ShieldCheck, AlertCircle, Video, Save, LoaderCircle } from "lucide-react";

import Button from "../../../../components/common/button/Button";
import DetailPanel from "../../../../components/common/form/DetailPanel";
import Tabs from "../../../../components/common/Tabs";
import { BADGE_TONES } from "../../../../components/common/badge/Badge";
import { EVENT_STATUS_META } from "../../../../constants/eventStatus";
import {
    getEventDetail as getOrganizerEventDetail,
    submitEvent,
    updateEventResaleConfig,
} from "../../services/eventService";
import { getSeatMapDetail as getOrganizerSeatMapDetail } from "../../services/seatMapService";
import {
    getEventDetail as getAdminEventDetail,
    getSeatMapDetail as getAdminSeatMapDetail,
} from "../../../admin/services/eventService";

import LocationLink from "../../../../components/common/LocationLink";
import EventSeatMapTab from "./EventSeatMapTab";

const TAB_INFO = "info";
const TAB_SEAT_MAP = "seat-map";
const TAB_RESALE = "resale";

function toLocalDateTime(value) {
    if (!value) return "";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return "";
    return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
}

// Thành phần hiển thị thông tin (khai báo ngoài component để không tạo mới mỗi render).
const InfoItem = ({ icon: Icon, label, value }) => (
    <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white">
            <Icon size={18} className="text-gray-500" />
        </div>

        <div className="min-w-0 pt-0.5">
            <p className="text-xs text-gray-400">{label}</p>
            <p className="mt-1 break-words text-sm font-medium text-gray-800">
                {value || "Chưa cập nhật"}
            </p>
        </div>
    </div>
);

// Tiêu đề từng khu vực.
const SectionTitle = ({ icon: Icon, children }) => (
    <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50">
            <Icon size={17} className="text-blue-600" />
        </div>

        <h4 className="text-sm font-semibold text-gray-900">
            {children}
        </h4>
    </div>
);

/**
 * @param {"organizer"|"admin"} scope - Ai đang xem modal.
 *   Admin dùng API riêng (/admin/...) vì không có quyền gọi
 *   route của Organizer.
 */
function EventDetailModal({
    event,
    onClose,
    onSuccess,
    onAlert,
    onApprove,
    onReject,
    showSubmit = true,
    scope = "organizer",
}) {
    const [loading, setLoading] = useState(false);
    const [currentStatus, setCurrentStatus] = useState(event?.status);

    // Danh sách sự kiện chỉ trả về seatMap kèm _count, không có danh sách
    // khu vực. Vì vậy cần tải chi tiết sự kiện để hiển thị khu vực/ghế.
    const [detail, setDetail] = useState(null);

    // Sơ đồ ghế đầy đủ (hình dạng, toạ độ, giá) để vẽ xem trước.
    const [seatMap, setSeatMap] = useState(null);
    const [activeTab, setActiveTab] = useState(TAB_INFO);
    const [resaleForm, setResaleForm] = useState({
        resaleEnabled: true,
        resaleEndAt: "",
        maxResalePrice: "",
    });
    const [savingResale, setSavingResale] = useState(false);

    const isAdmin = scope === "admin";

    const fetchEventDetail = isAdmin
        ? getAdminEventDetail
        : getOrganizerEventDetail;

    const fetchSeatMapDetail = isAdmin
        ? getAdminSeatMapDetail
        : getOrganizerSeatMapDetail;

    // Đồng bộ trạng thái khi mở sự kiện khác.
    useEffect(() => {
        setCurrentStatus(event?.status);
        setActiveTab(TAB_INFO);
        setResaleForm({
            resaleEnabled: event?.resaleEnabled !== false,
            resaleEndAt: toLocalDateTime(event?.resaleEndAt),
            maxResalePrice: event?.maxResalePrice ?? "",
        });
    }, [event]);

    useEffect(() => {
        if (!event?.id) {
            setDetail(null);
            return;
        }

        let cancelled = false;

        const loadDetail = async () => {
            try {
                const result = await fetchEventDetail(event.id);

                if (cancelled) return;

                setDetail(result?.data || null);
            } catch (error) {
                if (cancelled) return;

                onAlert?.(
                    "error",
                    error.response?.data?.message ||
                        error.message ||
                        "Không thể tải chi tiết sự kiện."
                );
            }
        };

        loadDetail();

        return () => {
            cancelled = true;
        };
    }, [event?.id, fetchEventDetail, onAlert]);

    useEffect(() => {
        if (!detail?.id) return;
        setResaleForm({
            resaleEnabled: detail.resaleEnabled !== false,
            resaleEndAt: toLocalDateTime(detail.resaleEndAt),
            maxResalePrice: detail.maxResalePrice ?? "",
        });
    }, [detail?.id, detail?.resaleEnabled, detail?.resaleEndAt, detail?.maxResalePrice]);

    // Tải sơ đồ ghế đầy đủ (khu vực + hình dạng + toạ độ + giá).
    useEffect(() => {
        const seatMapId =
            detail?.seatMapId || event?.seatMapId || event?.seatMap?.id;

        if (!seatMapId) {
            setSeatMap(null);
            return;
        }

        let cancelled = false;

        const loadSeatMap = async () => {
            try {
                const result = await fetchSeatMapDetail(seatMapId);

                if (cancelled) return;

                setSeatMap(result?.data || null);
            } catch (error) {
                if (cancelled) return;

                // Fallback: dữ liệu sơ đồ đã kèm trong chi tiết sự kiện
                // vẫn đủ để vẽ xem trước.
                setSeatMap(
                    detail?.seatMap || event?.seatMap || null
                );

                // Không chặn modal nếu lỗi sơ đồ, chỉ báo nhẹ cho người dùng.
                onAlert?.(
                    "error",
                    error.response?.data?.message ||
                        error.message ||
                        "Không thể tải sơ đồ ghế."
                );
            }
        };

        loadSeatMap();

        return () => {
            cancelled = true;
        };
    }, [
        detail?.seatMapId,
        detail?.seatMap,
        event?.seatMapId,
        event?.seatMap,
        fetchSeatMapDetail,
        onAlert,
    ]);

    if (!event) return null;

    // Ưu tiên dữ liệu chi tiết, fallback về dữ liệu trong danh sách.
    const sessions = detail?.sessions || event.sessions || [];

    const status = EVENT_STATUS_META[currentStatus] || {
        label: "Chưa xác định",
        tone: "neutral",
    };

    // Lưu ý: cần ngoặc để tránh operator precedence làm cho
    // trạng thái REJECTED luôn hiện nút gửi dù showSubmit = false.
    const canSubmit =
        showSubmit &&
        (currentStatus === "DRAFT" || currentStatus === "REJECTED");

    const isPending = currentStatus === "PENDING";

    // Lý do từ chối (nếu có) để Admin/organizer nắm được.
    const rejectReason =
        detail?.rejectReason || event?.rejectReason || "";

    // Ban tổ chức - lấy từ chi tiết trước, fallback về danh sách.
    const organizer =
        detail?.organizer || event?.organizer || null;

    const organizerName =
        organizer?.organizerProfile?.organizationName ||
        organizer?.profile?.fullName ||
        organizer?.username ||
        "—";

    // Định dạng ngày giờ.
    const formatDate = (date) => {
        if (!date) return "Chưa cập nhật";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Chưa cập nhật";
        }

        return new Intl.DateTimeFormat("vi-VN", {
            dateStyle: "medium",
            timeStyle: "short",
        }).format(parsedDate);
    };

    // Gửi sự kiện đến Admin phê duyệt.
    const handleSubmit = async () => {
        if (loading || !canSubmit) return;

        try {
            setLoading(true);

            await submitEvent(event.id);

            setCurrentStatus("PENDING");

            onSuccess?.("Đã gửi sự kiện đến Admin để phê duyệt.");
        } catch (error) {
            const message =
                error.response?.data?.message ||
                error.response?.data?.error ||
                error.message ||
                "Không thể gửi sự kiện để phê duyệt.";

            onAlert?.("error", message);
        } finally {
            setLoading(false);
        }
    };

    const handleSaveResale = async () => {
        if (loading || savingResale || isAdmin) return;

        try {
            setSavingResale(true);

            const maxPrice =
                resaleForm.maxResalePrice === "" ||
                resaleForm.maxResalePrice === null
                    ? null
                    : Number(resaleForm.maxResalePrice);
            if (maxPrice !== null && (!Number.isFinite(maxPrice) || maxPrice <= 0)) {
                onAlert?.("error", "Giá bán lại tối đa phải lớn hơn 0.");
                return;
            }

            await updateEventResaleConfig(event.id, {
                resaleEnabled: Boolean(resaleForm.resaleEnabled),
                resaleEndAt: resaleForm.resaleEndAt || null,
                maxResalePrice: maxPrice,
            });

            onSuccess?.("Đã cập nhật cấu hình bán lại vé cho sự kiện.");
        } catch (error) {
            onAlert?.(
                "error",
                error.response?.data?.message ||
                    error.message ||
                    "Không thể cập nhật cấu hình bán lại vé."
            );
        } finally {
            setSavingResale(false);
        }
    };

    // Thành phần hiển thị thông tin.

    return (
        <DetailPanel
            title="Chi tiết sự kiện"
            subtitle="Thông tin chi tiết và trạng thái sự kiện"
            onClose={onClose}
            size="xl"
            overlayClassName="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-5"
            panelClassName="shadow-2xl"
            headerClassName="shrink-0 border-b border-gray-100 px-6 py-4"
            bodyClassName="p-0"
            footerClassName="shrink-0 border-t border-gray-100 bg-white px-6 py-4"
            closeButtonClassName="shrink-0 rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
            headerExtra={
                <div className="shrink-0 border-b border-gray-100 px-6">
                    <Tabs
                        tabs={[
                            {
                                id: TAB_INFO,
                                label: "Thông tin sự kiện",
                                icon: FileText,
                            },
                            {
                                id: TAB_SEAT_MAP,
                                label: "Sơ đồ ghế",
                                icon: Armchair,
                            },
                            ...(!isAdmin
                                ? [{
                                    id: TAB_RESALE,
                                    label: "Bán lại vé",
                                    icon: Repeat2,
                                }]
                                : []),
                        ]}
                        defaultTab={TAB_INFO}
                        onChange={setActiveTab}
                    />
                </div>
            }
            footer={
                <div className="flex w-full flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-gray-500">
                        {showSubmit &&
                            (isPending
                                ? "Sự kiện đã gửi và đang chờ Admin xét duyệt."
                                : canSubmit
                                ? "Sự kiện chưa được gửi phê duyệt."
                                : "")}
                    </div>

                    <div className="flex items-center gap-3">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={onClose}
                            disabled={loading}
                        >
                            Đóng
                        </Button>

                        {canSubmit && (
                            <Button
                                type="button"
                                variant="primary"
                                onClick={handleSubmit}
                                disabled={loading}
                            >
                                <Send size={16} />
                                {loading ? "Đang gửi..." : "Gửi phê duyệt"}
                            </Button>
                        )}

                        {showSubmit && isPending && (
                            <Button
                                type="button"
                                variant="secondary"
                                disabled
                            >
                                <ClipboardCheck size={16} />
                                Đã gửi phê duyệt
                            </Button>
                        )}

                        {/* ADMIN: duyệt / từ chối ngay trong modal */}
                        {isAdmin && isPending && (
                            <>
                                <Button
                                    type="button"
                                    variant="danger"
                                    onClick={onReject}
                                    disabled={loading}
                                >
                                    <X size={16} />
                                    Từ chối
                                </Button>

                                <Button
                                    type="button"
                                    variant="success"
                                    onClick={onApprove}
                                    disabled={loading}
                                >
                                    <ClipboardCheck size={16} />
                                    Duyệt sự kiện
                                </Button>
                            </>
                        )}
                    </div>
                </div>
            }
        >
            <div
                className={`space-y-7 p-6 ${
                    activeTab === TAB_SEAT_MAP ? "hidden" : ""
                }`}
            >

                    {/* EVENT OVERVIEW */}
                    <div className="flex flex-col gap-5 sm:flex-row">
                        <div className="h-36 w-36 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                            {event.thumbnailUrl ? (
                                <img
                                    src={event.thumbnailUrl}
                                    alt={event.name}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full flex-col items-center justify-center gap-2 text-gray-400">
                                    <ImageIcon size={30} />
                                    <span className="text-xs">
                                        Chưa có thumbnail
                                    </span>
                                </div>
                            )}
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col justify-center gap-3">
                            <div>
                                <span
                                    className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${BADGE_TONES[status.tone]?.soft || "bg-slate-100 text-slate-700"}`}
                                >
                                    {status.label}
                                </span>
                            </div>

                            <h3 className="text-xl font-semibold leading-snug text-gray-900 sm:text-2xl">
                                {event.name}
                            </h3>

                            {event.slug && (
                                <div className="flex min-w-0 items-center gap-2 text-sm text-gray-400">
                                    <Link size={15} className="shrink-0" />
                                    <span className="truncate">
                                        /events/{event.slug}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* BANNER */}
                    {event.bannerUrl && (
                        <div className="space-y-3">
                            <SectionTitle icon={ImageIcon}>
                                Ảnh banner
                            </SectionTitle>

                            <div className="overflow-hidden rounded-xl bg-gray-50">
                                <img
                                    src={event.bannerUrl}
                                    alt={`Banner ${event.name}`}
                                    className="max-h-72 w-full object-cover"
                                />
                            </div>
                        </div>
                    )}

                    {/* EVENT INFORMATION */}
                    <div className="space-y-4">
                        <SectionTitle icon={FileText}>
                            Thông tin sự kiện
                        </SectionTitle>

                        <div className="grid grid-cols-1 gap-5 rounded-xl bg-gray-50/80 p-5 sm:grid-cols-2">
                            <InfoItem
                                icon={Tag}
                                label="Danh mục"
                                value={
                                    event.category?.name ||
                                    event.categoryName ||
                                    "Chưa phân loại"
                                }
                            />

                            <InfoItem
                                icon={
                                    event.location?.toLowerCase().includes("online") ||
                                    event.location?.toLowerCase().includes("trực tuyến") ||
                                    event.location?.toLowerCase().includes("zoom") ||
                                    event.location?.toLowerCase().includes("meet")
                                        ? Video
                                        : MapPin
                                }
                                label={
                                    event.location?.toLowerCase().includes("online") ||
                                    event.location?.toLowerCase().includes("trực tuyến") ||
                                    event.location?.toLowerCase().includes("zoom") ||
                                    event.location?.toLowerCase().includes("meet")
                                        ? "Hình thức tổ chức"
                                        : "Địa điểm tổ chức"
                                }
                                value={<LocationLink location={event.location} />}
                            />
                        </div>
                    </div>

                    {/* BAN TỔ CHỨC - Admin cần xem để duyệt */}
                    {(isAdmin || organizer) && (
                        <div className="space-y-4">
                            <SectionTitle icon={Users}>
                                Ban tổ chức
                            </SectionTitle>

                            <div className="grid grid-cols-1 gap-5 rounded-xl bg-gray-50/80 p-5 sm:grid-cols-2">
                                <InfoItem
                                    icon={Users}
                                    label="Tên đơn vị / người tổ chức"
                                    value={organizerName}
                                />

                                <InfoItem
                                    icon={Mail}
                                    label="Email liên hệ"
                                    value={
                                        organizer?.email ||
                                        event?.contactEmail ||
                                        "—"
                                    }
                                />

                                <InfoItem
                                    icon={Phone}
                                    label="Số điện thoại"
                                    value={
                                        event?.contactPhone ||
                                        organizer?.phone ||
                                        "—"
                                    }
                                />

                                <InfoItem
                                    icon={ShieldCheck}
                                    label="Trạng thái ban tổ chức"
                                    value={
                                        organizer?.organizerProfile
                                            ?.isVerified
                                            ? "Đã xác minh"
                                            : "Chưa xác minh"
                                    }
                                />
                            </div>
                        </div>
                    )}

                    {/* LÝ DO TỪ CHỐI */}
                    {rejectReason && (
                        <div className="space-y-4">
                            <SectionTitle icon={AlertCircle}>
                                Lý do từ chối
                            </SectionTitle>

                            <div className="rounded-xl border border-red-100 bg-red-50/70 p-5">
                                <p className="whitespace-pre-line text-sm leading-6 text-red-700">
                                    {rejectReason}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* EVENT TIME */}
                    <div className="space-y-4">
                        <SectionTitle icon={CalendarDays}>
                            Thời gian diễn ra
                        </SectionTitle>

                        <div className="grid grid-cols-1 gap-5 rounded-xl bg-gray-50/80 p-5 sm:grid-cols-2">
                            <InfoItem
                                icon={CalendarDays}
                                label="Thời gian bắt đầu"
                                value={formatDate(event.startAt)}
                            />

                            <InfoItem
                                icon={CalendarDays}
                                label="Thời gian kết thúc"
                                value={formatDate(event.endAt)}
                            />
                        </div>
                    </div>

                    {/* SESSIONS */}
                    <div className="space-y-4">
                        <SectionTitle icon={CalendarClock}>
                            Suất diễn ({sessions.length})
                        </SectionTitle>

                        {sessions.length === 0 ? (
                            <p className="rounded-xl bg-gray-50/80 p-5 text-sm text-gray-500">
                                Sự kiện chưa có suất diễn riêng, diễn ra liên tục
                                trong khoảng thời gian trên.
                            </p>
                        ) : (
                            <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl bg-gray-50/80">
                                {sessions.map((session, index) => (
                                    <li
                                        key={session.id}
                                        className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm"
                                    >
                                        <span className="font-semibold text-gray-800">
                                            Suất {index + 1}
                                        </span>
                                        <span className="text-gray-600">
                                            {formatDate(session.startAt)} -{" "}
                                            {formatDate(session.endAt)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {/* SALE TIME */}
                    <div className="space-y-4">
                        <SectionTitle icon={Clock}>
                            Thời gian mở bán vé
                        </SectionTitle>

                        <div className="grid grid-cols-1 gap-5 rounded-xl bg-gray-50/80 p-5 sm:grid-cols-2">
                            <InfoItem
                                icon={Clock}
                                label="Bắt đầu mở bán"
                                value={formatDate(event.saleStartAt)}
                            />

                            <InfoItem
                                icon={Clock}
                                label="Kết thúc mở bán"
                                value={formatDate(event.saleEndAt)}
                            />
                        </div>
                    </div>

                    {/* DESCRIPTION */}
                    <div className="space-y-4">
                        <SectionTitle icon={FileText}>
                            Mô tả sự kiện
                        </SectionTitle>

                        <div className="rounded-xl bg-gray-50/80 p-5">
                            <RichText
                                html={event.description}
                                className="text-sm leading-relaxed text-gray-700"
                                emptyText="Chưa có mô tả."
                            />
                        </div>
                    </div>

                    {/* APPROVAL INFORMATION */}
                    {isPending && (
                        <div className="flex items-start gap-3 rounded-xl border border-amber-100 bg-amber-50/70 p-4">
                            <ClipboardCheck
                                size={20}
                                className="mt-0.5 shrink-0 text-amber-600"
                            />

                            <div>
                                <p className="text-sm font-semibold text-amber-800">
                                    Sự kiện đang chờ phê duyệt
                                </p>
                                <p className="mt-1 text-xs leading-5 text-amber-700">
                                    {isAdmin
                                        ? "Hãy kiểm tra thông tin, sơ đồ ghế và giá vé trước khi duyệt hoặc từ chối."
                                        : "Sự kiện đã được gửi đến Admin. Vui lòng chờ kết quả xét duyệt."}
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* TAB: SƠ ĐỒ GHẾ */}
                {activeTab === TAB_SEAT_MAP && (
                    <div className="space-y-5 p-6">
                        <EventSeatMapTab seatMap={seatMap} />
                    </div>
                )}

                {/* TAB: BÁN LẠI VÉ */}
                {activeTab === TAB_RESALE && !isAdmin && (
                    <div className="space-y-5 p-6">
                        <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
                            Cấu hình bán lại vé cho sự kiện này. Admin có thể tắt sàn resale toàn hệ thống; khi đó cấu hình của bạn sẽ không có hiệu lực.
                        </div>

                        <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 p-4">
                            <div>
                                <p className="text-sm font-semibold text-gray-900">Cho phép bán lại vé</p>
                                <p className="mt-1 text-xs text-gray-500">Tắt để ngăn người dùng đăng bán lại vé của sự kiện này.</p>
                            </div>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={resaleForm.resaleEnabled}
                                onClick={() => setResaleForm((prev) => ({ ...prev, resaleEnabled: !prev.resaleEnabled }))}
                                className={`relative h-6 w-11 shrink-0 rounded-full transition ${resaleForm.resaleEnabled ? "bg-blue-600" : "bg-gray-300"}`}
                            >
                                <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${resaleForm.resaleEnabled ? "left-6" : "left-1"}`} />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <label className="block">
                                <span className="mb-2 block text-sm font-medium text-gray-700">Hạn chót bán lại</span>
                                <input
                                    type="datetime-local"
                                    value={resaleForm.resaleEndAt}
                                    onChange={(e) => setResaleForm((prev) => ({ ...prev, resaleEndAt: e.target.value }))}
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                                <span className="mt-1 block text-xs text-gray-500">Để trống = dùng thời gian bắt đầu sự kiện.</span>
                            </label>
                            <label className="block">
                                <span className="mb-2 block text-sm font-medium text-gray-700">Giá bán lại tối đa (VNĐ)</span>
                                <input
                                    type="number"
                                    min="1"
                                    value={resaleForm.maxResalePrice}
                                    onChange={(e) => setResaleForm((prev) => ({ ...prev, maxResalePrice: e.target.value }))}
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                                <span className="mt-1 block text-xs text-gray-500">Để trống = áp cấu hình giá của Admin.</span>
                            </label>
                        </div>

                        <div className="flex justify-end">
                            <Button type="button" variant="primary" onClick={handleSaveResale} disabled={loading || savingResale}>
                                {savingResale ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}
                                {savingResale ? "Đang lưu..." : "Lưu cấu hình resale"}
                            </Button>
                        </div>
                    </div>
                )}

        </DetailPanel>
    );
}

export default EventDetailModal;