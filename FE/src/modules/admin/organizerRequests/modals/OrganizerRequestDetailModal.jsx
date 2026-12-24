import {
    Building2,
    X,
    ExternalLink,
    AlertCircle,
    Check,
    Loader2,
    CalendarClock,
    UserRound,
    FileBadge,
    Globe,
    MapPin,
    Mail,
    Phone,
    IdCard,
    ReceiptText,
} from "lucide-react";

import DetailPanel from "../../../../components/common/form/DetailPanel";
import { StatusBadge } from "../../../../components/common/badge/Badge";
import { ORGANIZER_REQUEST_STATUS_META } from "../constants/organizerRequestStatus";

const formatDateTime = (value) =>
    value ? new Date(value).toLocaleString("vi-VN") : "—";

function Section({ icon: Icon, title, children }) {
    return (
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
            <header className="flex items-center gap-2 border-b border-gray-100 bg-gray-50 px-4 py-3">
                <Icon className="h-4 w-4 shrink-0 text-blue-600" />
                <h4 className="text-sm font-semibold text-gray-900">{title}</h4>
            </header>
            <div className="p-4">{children}</div>
        </section>
    );
}

function Field({ label, icon: Icon, children, className = "" }) {
    return (
        <div className={`min-w-0 ${className}`}>
            <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                {Icon && <Icon className="h-3.5 w-3.5 text-gray-400" />}
                {label}
            </p>
            <div className="mt-1 break-words text-sm font-semibold text-gray-900">
                {children || <span className="font-normal text-gray-400">Chưa cập nhật</span>}
            </div>
        </div>
    );
}

function DocumentPreview({ label, src, onZoom }) {
    return (
        <div>
            <p className="mb-2 text-xs font-medium text-gray-500">{label}</p>
            {src ? (
                <button
                    type="button"
                    onClick={() => onZoom?.(src)}
                    className="group relative block w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-50"
                    title="Nhấn để xem ảnh"
                >
                    <img
                        src={src}
                        alt={label}
                        className="max-h-52 w-full object-contain transition group-hover:scale-[1.02]"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-xs font-medium text-white opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
                        Bấm để phóng to
                    </span>
                </button>
            ) : (
                <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 text-xs text-gray-400">
                    Chưa tải lên
                </div>
            )}
        </div>
    );
}

export default function OrganizerRequestDetailModal({
    show,
    onClose,
    request,
    loading,
    onOpenApprove,
    onOpenReject,
    onZoomImage,
}) {
    if (!show) return null;

    const isIndividual = request?.organizerType === "INDIVIDUAL";

    return (
        <DetailPanel
            icon={Building2}
            title="Chi tiết hồ sơ Ban Tổ Chức"
            onClose={onClose}
            size="lg"
            panelClassName="shadow-2xl"
            headerClassName="border-b border-gray-200 px-6 py-4"
            bodyClassName="space-y-4 bg-gray-50/60 p-6"
            footerClassName="justify-between border-t border-gray-200 px-6 py-4"
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-100"
                    >
                        Đóng
                    </button>

                    {request?.status === "PENDING" && (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => onOpenReject(request)}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                            >
                                <X className="h-4 w-4" />
                                Từ chối
                            </button>
                            <button
                                type="button"
                                onClick={() => onOpenApprove(request)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-emerald-700"
                            >
                                <Check className="h-4 w-4" />
                                Phê duyệt
                            </button>
                        </div>
                    )}
                </>
            }
        >
            {loading || !request ? (
                <div className="flex flex-col items-center justify-center gap-3 py-16 text-gray-500">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                    <p className="text-sm font-medium">Đang tải chi tiết hồ sơ...</p>
                </div>
            ) : (
                <>
                    {/* Tổng quan trạng thái */}
                    <div className="rounded-2xl border border-gray-200 bg-white p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-gray-500">
                                    Trạng thái xét duyệt
                                </p>
                                <div className="mt-1.5">
                                    <StatusBadge
                                        status={request.status}
                                        meta={ORGANIZER_REQUEST_STATUS_META}
                                        size="md"
                                        ring
                                    />
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600">
                                <span className="flex items-center gap-1.5">
                                    <CalendarClock className="h-3.5 w-3.5 text-gray-400" />
                                    Nộp lúc: {formatDateTime(request.createdAt)}
                                </span>
                                {request.reviewedAt && (
                                    <span className="flex items-center gap-1.5">
                                        <Check className="h-3.5 w-3.5 text-gray-400" />
                                        Duyệt lúc: {formatDateTime(request.reviewedAt)}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Lý do từ chối */}
                    {request.status === "REJECTED" && request.rejectReason && (
                        <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
                            <p className="flex items-center gap-1.5 text-sm font-semibold text-red-800">
                                <AlertCircle className="h-4 w-4" />
                                Lý do từ chối
                            </p>
                            <p className="mt-1 text-sm text-red-700">{request.rejectReason}</p>
                        </div>
                    )}

                    {/* 1. Thông tin tổ chức */}
                    <Section icon={Building2} title="Thông tin tổ chức">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Field label="Tên tổ chức">{request.organizationName}</Field>
                            <Field label="Loại hình">
                                {isIndividual ? "Cá nhân / CLB" : "Doanh nghiệp / Công ty"}
                            </Field>
                            <Field label="Địa chỉ" icon={MapPin} className="sm:col-span-2">
                                {request.address}
                            </Field>
                            <Field label="Website / Mạng xã hội" icon={Globe} className="sm:col-span-2">
                                {request.website ? (
                                    <a
                                        href={request.website}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                                    >
                                        {request.website}
                                        <ExternalLink className="h-3.5 w-3.5" />
                                    </a>
                                ) : null}
                            </Field>
                            <Field label="Mô tả hoạt động" className="sm:col-span-2">
                                <p className="rounded-xl bg-gray-50 p-3 text-sm font-normal leading-relaxed text-gray-700">
                                    {request.description || "Không có mô tả"}
                                </p>
                            </Field>
                        </div>
                    </Section>

                    {/* 2. Người đại diện */}
                    <Section icon={UserRound} title="Người đại diện & tài khoản gửi">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <Field label="Họ tên người nộp">
                                {request.user?.fullName ||
                                    request.applicant?.fullName ||
                                    request.user?.email}
                            </Field>
                            <Field label="Email liên hệ" icon={Mail}>
                                {request.contactEmail}
                            </Field>
                            <Field label="Số điện thoại" icon={Phone}>
                                {request.contactPhone}
                            </Field>
                        </div>
                    </Section>

                    {/* 3. Giấy tờ pháp lý */}
                    <Section icon={FileBadge} title="Giấy tờ định danh & pháp lý">
                        {isIndividual ? (
                            <>
                                <Field label="Số CCCD / Hộ chiếu" icon={IdCard}>
                                    <span className="font-mono">{request.idCardNumber}</span>
                                </Field>
                                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <DocumentPreview
                                        label="Ảnh CCCD mặt trước"
                                        src={request.idFrontImage}
                                        onZoom={onZoomImage}
                                    />
                                    <DocumentPreview
                                        label="Ảnh CCCD mặt sau"
                                        src={request.idBackImage}
                                        onZoom={onZoomImage}
                                    />
                                </div>
                            </>
                        ) : (
                            <>
                                <Field label="Mã số thuế doanh nghiệp" icon={ReceiptText}>
                                    <span className="font-mono">{request.taxCode}</span>
                                </Field>
                                <div className="mt-4">
                                    <DocumentPreview
                                        label="Giấy phép đăng ký kinh doanh"
                                        src={request.businessLicense}
                                        onZoom={onZoomImage}
                                    />
                                </div>
                            </>
                        )}
                    </Section>
                </>
            )}
        </DetailPanel>
    );
}
