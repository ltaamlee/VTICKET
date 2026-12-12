import {
  FileText,
  Mail,
  Phone,
  MapPin,
  Loader2,
} from "lucide-react";

import IconButton from "../../../../components/common/button/IconButton";
import { StatusBadge } from "../../../../components/common/badge/Badge";
import { ORGANIZER_REQUEST_STATUS_META } from "../constants/organizerRequestStatus";

export default function OrganizerRequestTable({
  requests,
  loading,
  currentPage = 1,
  pageSize = 10,
  onViewDetail,
  onOpenApprove,
  onOpenReject,
}) {
    return (
        <div className="w-full min-w-0 overflow-hidden">
            <table className="admin-table w-full table-fixed text-left text-sm text-gray-900">
                <thead className="text-xs">
                    <tr>
                        <th className="w-12 px-3 py-4 sm:px-4">STT</th>
                        <th className="px-3 py-4 sm:px-4">Tên Đơn vị / Tổ chức</th>
                        <th className="hidden w-28 px-3 py-4 md:table-cell md:px-4">Loại hình</th>
                        <th className="hidden px-3 py-4 lg:table-cell lg:w-64 lg:px-4">Người nộp & Liên hệ</th>
                        <th className="hidden w-32 px-3 py-4 md:table-cell md:px-4">Ngày nộp</th>
                        <th className="w-32 px-3 py-4 sm:px-4">Trạng thái</th>
                        <th className="w-28 px-2 py-4 text-center">Thao tác</th>
                    </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                    {loading ? (
                        <tr>
                            <td colSpan={7} className="py-12 text-center text-gray-400">
                                <div className="flex flex-col items-center justify-center gap-3">
                                    <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
                                    <span>Đang tải dữ liệu đơn đăng ký...</span>
                                </div>
                            </td>
                        </tr>
                    ) : requests.length === 0 ? (
                        <tr>
                            <td colSpan={7} className="py-12 text-center text-gray-400">
                                <div className="flex flex-col items-center justify-center gap-2">
                                    <FileText className="h-10 w-10 text-gray-300" />
                                    <p className="font-medium text-gray-600">Không có đơn đăng ký nào</p>
                                    <p className="text-xs">Không tìm thấy yêu cầu phù hợp với bộ lọc hiện tại</p>
                                </div>
                            </td>
                        </tr>
                    ) : (
                        requests.map((item, index) => (
                            <tr key={item.id} className="hover:bg-gray-50/60 transition">
                                <td className="px-3 py-4 sm:px-4">
                                    {(currentPage - 1) * pageSize + index + 1}
                                </td>
                                {/* Tên tổ chức */}
                                <td className="px-3 py-4 sm:px-4">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 font-bold">
                                            {item.organizationName?.charAt(0)?.toUpperCase() || "B"}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-semibold text-gray-900 truncate" title={item.organizationName}>
                                                {item.organizationName}
                                            </p>
                                            {item.address && (
                                                <p className="text-xs text-gray-400 truncate flex items-center gap-1 mt-0.5" title={item.address}>
                                                    <MapPin className="h-3 w-3 shrink-0" />
                                                    {item.address}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </td>

                                {/* Loại hình */}
                                <td className="hidden px-3 py-4 whitespace-nowrap md:table-cell md:px-4">
                                    {item.organizerType === "BUSINESS" ? (
                                        <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 px-2 py-1 text-xs font-semibold text-purple-700 ring-1 ring-purple-600/20">
                                            Doanh nghiệp
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-600/20">
                                            Cá nhân
                                        </span>
                                    )}
                                </td>

                                {/* Người nộp & Liên hệ */}
                                <td className="hidden px-3 py-4 lg:table-cell lg:px-4">
                                    <div className="space-y-0.5">
                                        <p className="truncate font-medium text-gray-900 text-xs sm:text-sm">
                                            {item.user?.fullName || item.applicant?.fullName || item.user?.email || item.contactEmail || "Người dùng"}
                                        </p>
                                        <p className="text-xs text-gray-500 flex items-center gap-1 truncate">
                                            <Mail className="h-3 w-3 shrink-0" />
                                            <span className="truncate">{item.contactEmail}</span>
                                        </p>
                                        <p className="text-xs text-gray-500 flex items-center gap-1 truncate">
                                            <Phone className="h-3 w-3 shrink-0" />
                                            {item.contactPhone}
                                        </p>
                                    </div>
                                </td>

                                {/* Ngày nộp */}
                                <td className="hidden px-3 py-4 whitespace-nowrap text-xs text-gray-500 md:table-cell md:px-4">
                                    {item.createdAt ? new Date(item.createdAt).toLocaleString("vi-VN") : "—"}
                                </td>

                                {/* Trạng thái */}
                                <td className="px-3 py-4 whitespace-nowrap sm:px-4">
                                    <StatusBadge
                                        status={item.status}
                                        meta={ORGANIZER_REQUEST_STATUS_META}
                                        size="md"
                                    />
                                </td>

                                {/* Thao tác */}
                                <td className="px-2 py-4">
                                    <div className="flex items-center justify-center gap-1.5">
                                        <IconButton
                                            icon="view"
                                            variant="view"
                                            title="Xem chi tiết hồ sơ"
                                            onClick={() => onViewDetail(item.id)}
                                        />

                                        {item.status === "PENDING" && (
                                            <>
                                                <IconButton
                                                    icon="approve"
                                                    variant="approve"
                                                    title="Phê duyệt đơn này"
                                                    onClick={() => onOpenApprove(item)}
                                                />

                                                <IconButton
                                                    icon="reject"
                                                    variant="reject"
                                                    title="Từ chối đơn này"
                                                    onClick={() => onOpenReject(item)}
                                                />
                                            </>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}
