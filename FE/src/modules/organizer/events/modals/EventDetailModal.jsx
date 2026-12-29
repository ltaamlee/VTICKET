import { useEffect, useState } from "react";
import RichText from "../../../../components/common/editor/RichText";
import { Repeat2, X, CalendarDays, CalendarClock, MapPin, Tag, Clock, FileText, Link, Send, Image as ImageIcon, ClipboardCheck, Armchair, Users, Mail, Phone, ShieldCheck, AlertCircle, Video, Save, LoaderCircle, ExternalLink, ZoomIn } from "lucide-react";

import Button from "../../../../components/common/button/Button";
import { Alert } from "../../../../components/common/Arlet";
import ImagePreviewModal from "../../../../components/common/ImagePreviewModal";
import { useAlert } from "../../../../contexts/AlertContext";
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

import EventSeatMapTab from "./EventSeatMapTab";
import { isOnlineEvent } from "../../../../utils/eventType";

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

// Một dòng thông tin: nhãn cố định chiều ngang, giá trị thẳng hàng.
const LINK_CLASS =
    "inline-flex max-w-full items-center gap-1 break-all font-semibold text-blue-600 hover:underline";

const toSafeLink = (value) => {
    if (typeof value !== "string") return null;
    const text = value.trim();
    const candidates = text.startsWith("http://") || text.startsWith("https://")
        ? [text]
        : text.match(/\b(?:https?:\/\/|www\.)\S+/gi) || [];

    for (const candidate of candidates) {
        try {
            const normalized = /^https?:\/\//i.test(candidate)
                ? candidate
                : `https://${candidate}`;
            const url = new URL(normalized);
            if (url.protocol === "http:" || url.protocol === "https:") {
                return { url: url.href, label: candidate };
            }
        } catch {
            continue;
        }
    }

    return null;
};

const Row = ({ icon: Icon, label, value, fallback = "—" }) => {
    const link = toSafeLink(value);

    return (
        <div className="flex items-baseline gap-3 py-2.5">
            <div className="flex w-48 shrink-0 items-center gap-2 text-sm text-gray-500">
                {Icon && <Icon size={15} className="shrink-0 text-gray-400" />}
                <span>{label}</span>
            </div>
            <div className="min-w-0 flex-1 whitespace-pre-line break-words text-sm font-medium text-gray-900">
                {link ? (
                    <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={LINK_CLASS}
                    >
                        <span className="min-w-0 truncate">{link.label}</span>
                        <ExternalLink size={13} className="shrink-0" />
                    </a>
                ) : (
                    value || fallback
                )}
            </div>
        </div>
    );
};

// Tiêu đề từng nhóm thông tin.
const SectionTitle = ({ icon: Icon, children }) => (
    <div className="flex items-center gap-2 border-b border-gray-100 pb-2.5">
        <Icon size={16} className="text-blue-600" />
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
    });
    const [savingResale, setSavingResale] = useState(false);
    const [previewImage, setPreviewImage] = useState(null);
    const { showAlert } = useAlert();

    const thumbnailUrl = detail?.thumbnailUrl || event?.thumbnailUrl;
    const bannerUrl = detail?.bannerUrl || event?.bannerUrl;

    const isOnline = isOnlineEvent(detail || event);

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
        });
    }, [detail?.id, detail?.resaleEnabled, detail?.resaleEndAt]);

    // Tải sơ đồ ghế đầy đủ (khu vực + hình dạng + toạ độ + giá).
    useEffect(() => {
        const seatMapId = isOnline
            ? null
            : (detail?.seatMapId || event?.seatMapId || event?.seatMap?.id);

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
        isOnline,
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

            await updateEventResaleConfig(event.id, {
                resaleEnabled: Boolean(resaleForm.resaleEnabled),
                resaleEndAt: resaleForm.resaleEndAt || null,
            });

            onSuccess?.("Đã cập nhật cấu hình bán lại vé cho sự kiện.");
            showAlert("success", "Đã cập nhật cấu hình bán lại vé cho sự kiện.");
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
        <>
            <DetailPanel
                icon={CalendarDays}
                title="Chi tiết sự kiện"
                onClose={onClose}
                size="xl"
                overlayClassName="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-5"
                panelClassName="shadow-2xl"
                headerClassName="shrink-0 px-6 py-4"
                bodyClassName="p-0"
                footerClassName="shrink-0 bg-white px-6 py-4"
                closeButtonClassName="shrink-0 rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                headerExtra={
                    <div className="shrink-0 px-6">
                        <Tabs
                            tabs={[
                                {
                                    id: TAB_INFO,
                                    label: "Thông tin sự kiện",
                                    icon: FileText,
                                },
                                ...(!isOnline
                                    ? [{
                                        id: TAB_SEAT_MAP,
                                        label: "Sơ đồ ghế",
                                        icon: Armchair,
                                    }]
                                    : []),
                                ...(!isAdmin
                                    ? [{
                                        id: TAB_RESALE,
                                        label: "Bán lại vé",
                                        icon: Repeat2,
                                    }]
                                    : []),
                            ]}
                            activeTab={activeTab}
                            onChange={setActiveTab}
                        />
                    </div>
                }
                footer={
                    <div className="flex w-full flex-wrap items-center justify-end gap-3">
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
                } footer={
                    <div className="flex w-full flex-wrap items-center justify-end gap-3">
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
                }
            >
                {activeTab === TAB_INFO && (
                    <div className="space-y-6 p-6">
                        {/* APPROVAL INFORMATION */}
                        {isPending && (
                            <Alert variant="warning" title="Sự kiện đang chờ phê duyệt">
                                {isAdmin
                                    ? "Hãy kiểm tra thông tin, sơ đồ ghế và giá vé trước khi duyệt hoặc từ chối."
                                    : "Sự kiện đã được gửi đến Admin. Vui lòng chờ kết quả xét duyệt."}
                            </Alert>
                        )}

                        {/* EVENT OVERVIEW */}
                        <div className="flex items-center gap-4 border-b border-gray-100 pb-5">
                            {thumbnailUrl ? (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setPreviewImage({
                                            url: thumbnailUrl,
                                            title: `Ảnh thumbnail ${event.name}`,
                                        })
                                    }
                                    className="group relative h-32 w-24 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-gray-50"
                                    title="Nhấn để xem ảnh thumbnail"
                                >
                                    <img
                                        src={thumbnailUrl}
                                        alt={event.name}
                                        className="h-full w-full object-contain"
                                    />
                                    <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
                                        <ZoomIn size={18} />
                                    </span>
                                </button>
                            ) : (
                                <div className="flex h-32 w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-gray-200 bg-gray-100 text-gray-400">
                                    <ImageIcon size={24} />
                                    <span className="text-[10px]">
                                        Chưa có ảnh
                                    </span>
                                </div>
                            )}

                            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                                <div>
                                    <span
                                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${BADGE_TONES[status.tone]?.soft || "bg-slate-100 text-slate-700"}`}
                                    >
                                        {status.label}
                                    </span>
                                </div>

                                <h3 className="truncate text-xl font-semibold text-gray-900">
                                    {event.name}
                                </h3>

                                {event.slug && (
                                    <div className="flex min-w-0 items-center gap-1.5 text-xs text-gray-500">
                                        <Link size={13} className="shrink-0" />
                                        <span className="truncate">
                                            /events/{event.slug}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>


                        {/* BANNER */}
                        {bannerUrl && (
                            <div className="space-y-3">
                                <SectionTitle icon={ImageIcon}>
                                    Ảnh banner
                                </SectionTitle>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setPreviewImage({
                                            url: bannerUrl,
                                            title: `Ảnh banner ${event.name}`,
                                        })
                                    }
                                    className="group relative block w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-50"
                                    title="Nhấn để xem ảnh banner"
                                >
                                    <div className="flex aspect-video w-full items-center justify-center">
                                        <img
                                            src={bannerUrl}
                                            alt={`Banner ${event.name}`}
                                            className="h-full w-full object-contain"
                                        />
                                    </div>

                                    <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
                                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/60 px-3 py-1.5 text-xs font-medium backdrop-blur-sm">
                                            <ZoomIn size={14} />
                                            Xem ảnh
                                        </span>
                                    </span>
                                </button>
                            </div>
                        )}

                        {/* THÔNG TIN CHUNG */}
                        <div className="space-y-3">
                            <SectionTitle icon={FileText}>
                                Thông tin sự kiện
                            </SectionTitle>

                            <div className="divide-y divide-gray-100">
                                <Row
                                    icon={Tag}
                                    label="Danh mục"
                                    value={
                                        event.category?.name ||
                                        event.categoryName
                                    }
                                    fallback="Chưa phân loại"
                                />

                                <Row
                                    icon={isOnline ? Video : MapPin}
                                    label={isOnline ? "Hình thức tổ chức" : "Địa điểm tổ chức"}
                                    value={event.location}
                                />
                            </div>
                        </div>

                        {/* THỜI GIAN */}
                        <div className="space-y-3">
                            <SectionTitle icon={CalendarDays}>
                                Thời gian
                            </SectionTitle>

                            <div className="divide-y divide-gray-100">
                                <Row
                                    icon={CalendarDays}
                                    label="Bắt đầu sự kiện"
                                    value={formatDate(event.startAt)}
                                    fallback="Chưa cập nhật"
                                />

                                <Row
                                    icon={CalendarDays}
                                    label="Kết thúc sự kiện"
                                    value={formatDate(event.endAt)}
                                    fallback="Chưa cập nhật"
                                />

                                <Row
                                    icon={Clock}
                                    label="Mở bán vé"
                                    value={
                                        [event.saleStartAt, event.saleEndAt].some(Boolean)
                                            ? `${formatDate(event.saleStartAt)} – ${formatDate(event.saleEndAt)}`
                                            : ""
                                    }
                                    fallback="Chưa cập nhật"
                                />

                                <Row
                                    icon={CalendarClock}
                                    label={`Suất diễn (${sessions.length})`}
                                    value={
                                        sessions.length === 0
                                            ? "Diễn ra liên tục trong khoảng thời gian trên"
                                            : sessions.map((session, index) =>
                                                `Suất ${index + 1}: ${formatDate(session.startAt)} – ${formatDate(session.endAt)}`
                                            ).join("\n")
                                    }
                                />
                            </div>
                        </div>

                        {/* BAN TỔ CHỨC - Admin cần xem để duyệt */}
                        {(isAdmin || organizer) && (
                            <div className="space-y-3">
                                <SectionTitle icon={Users}>
                                    Ban tổ chức
                                </SectionTitle>

                                <div className="divide-y divide-gray-100">
                                    <Row
                                        icon={Users}
                                        label="Đơn vị / người tổ chức"
                                        value={organizerName}
                                    />

                                    <Row
                                        icon={Mail}
                                        label="Email liên hệ"
                                        value={
                                            organizer?.email ||
                                            event?.contactEmail
                                        }
                                    />

                                    <Row
                                        icon={Phone}
                                        label="Số điện thoại"
                                        value={
                                            event?.contactPhone ||
                                            organizer?.phone
                                        }
                                    />

                                    <Row
                                        icon={ShieldCheck}
                                        label="Trạng thái xác minh"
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
                            <div className="space-y-3">
                                <SectionTitle icon={AlertCircle}>
                                    Lý do từ chối
                                </SectionTitle>

                                <Alert variant="error" title="Lý do từ chối">
                                    <p className="whitespace-pre-line leading-6">
                                        {rejectReason}
                                    </p>
                                </Alert>
                            </div>
                        )}

                        {/* MÔ TẢ */}
                        <div className="space-y-3">
                            <SectionTitle icon={FileText}>
                                Mô tả sự kiện
                            </SectionTitle>

                            <RichText
                                html={event.description}
                                className="text-sm leading-relaxed text-gray-700"
                                emptyText="Chưa có mô tả."
                            />
                        </div>
                    </div>
                )}

                {/* TAB: SƠ ĐỒ GHẾ */}
                {!isOnline && activeTab === TAB_SEAT_MAP && (
                    <div className="space-y-5 p-6">
                        <EventSeatMapTab
                            event={detail || event}
                            seatMap={seatMap}
                            isAdmin={isAdmin}
                        />
                    </div>
                )}

                {/* TAB: BÁN LẠI VÉ */}
                {activeTab === TAB_RESALE && !isAdmin && (
                    <div className="space-y-6 p-6">
                        <div className="space-y-3">
                            <SectionTitle icon={Repeat2}>
                                Thiết lập bán lại
                            </SectionTitle>

                            <div className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                                <div className="flex items-center justify-between gap-4 p-4">
                                    <div className="min-w-0">
                                        <label
                                            htmlFor="resale-enabled-switch"
                                            className="block cursor-pointer text-sm font-medium text-gray-900"
                                        >
                                            Cho phép bán lại vé
                                        </label>
                                        <p className="mt-1 text-xs text-gray-500">
                                            Tắt để ngăn người dùng đăng bán lại vé của sự kiện này.
                                        </p>
                                    </div>
                                    <button
                                        id="resale-enabled-switch"
                                        type="button"
                                        role="switch"
                                        aria-checked={resaleForm.resaleEnabled}
                                        onClick={() =>
                                            setResaleForm((prev) => ({
                                                ...prev,
                                                resaleEnabled: !prev.resaleEnabled,
                                            }))
                                        }
                                        className={`relative h-6 w-11 shrink-0 rounded-full transition ${resaleForm.resaleEnabled ? "bg-blue-600" : "bg-gray-300"}`}
                                    >
                                        <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${resaleForm.resaleEnabled ? "left-6" : "left-1"}`} />
                                    </button>
                                </div>

                                <div className="p-4">
                                    <label
                                        htmlFor="resale-end-at"
                                        className="mb-2 block text-sm font-medium text-gray-700"
                                    >
                                        Hạn chót bán lại
                                    </label>
                                    <input
                                        id="resale-end-at"
                                        type="datetime-local"
                                        value={resaleForm.resaleEndAt}
                                        max={toLocalDateTime(event.startAt) || undefined}
                                        disabled={!resaleForm.resaleEnabled}
                                        onChange={(e) => setResaleForm((prev) => ({ ...prev, resaleEndAt: e.target.value }))}
                                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400"
                                    />
                                    <p className="mt-1.5 text-xs text-gray-500">
                                        Để trống = hết hạn khi sự kiện bắt đầu. Giá bán lại tối đa do Admin cấu hình.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end border-t border-gray-100 pt-4">
                            <Button type="button" variant="primary" onClick={handleSaveResale} disabled={loading || savingResale}>
                                {savingResale ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}
                                {savingResale ? "Đang lưu..." : "Lưu cấu hình resale"}
                            </Button>
                        </div>
                    </div>
                )}

            </DetailPanel>

            <ImagePreviewModal
                isOpen={Boolean(previewImage)}
                src={previewImage}
                onClose={() => setPreviewImage(null)}
            />
        </>
    );
}

export default EventDetailModal;