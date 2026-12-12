import { useState } from "react";
import { Armchair } from "lucide-react";

import IconButton from "../../../components/common/button/IconButton";
import { Badge } from "../../../components/common/badge/Badge";
import { EVENT_STATUS_META } from "../../../constants/eventStatus";

import EventDetailModal from "./modals/EventDetailModal";
import EventFormModal from "./modals/EventFormModal";
import EventDeleteModal from "./modals/EventDeleteModal";
import { getEventDetail } from "../services/eventService";

function EventTable({
    events = [],
    categories = [],
    loading = false,
    currentPage = 1,
    pageSize = 10,
    onRefresh,
    onAlert,
    onManageSeatMaps,
    seatMapRefreshKey = 0,
}) {
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [modalType, setModalType] = useState(null);

    const openEventDetail = async (event, type) => {
        try {
            const result = await getEventDetail(event.id);
            setSelectedEvent(result.data || event);
            setModalType(type);
        } catch (error) {
            onAlert?.(
                "error",
                error.message || "Không thể tải chi tiết sự kiện."
            );
        }
    };

    const handleView = (event) => {
        openEventDetail(event, "view");
    };

    const handleEdit = (event) => {
        openEventDetail(event, "edit");
    };

    const handleDelete = (event) => {
        setSelectedEvent(event);
        setModalType("delete");
    };

    const handleCloseModal = () => {
        setSelectedEvent(null);
        setModalType(null);
    };

    // Sang tab quản lý sơ đồ: đóng modal sửa trước vì overlay modal
    // sẽ che khuất tab bên dưới.
    const handleManageSeatMaps = () => {
        handleCloseModal();
        onManageSeatMaps?.();
    };

    const handleSuccess = (message) => {
        handleCloseModal();
        onRefresh?.();
        onAlert?.("success", message);
    };

    const formatDate = (date) => {
        if (!date) return "Chưa cập nhật";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Không hợp lệ";
        }

        return new Intl.DateTimeFormat("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        }).format(parsedDate);
    };

    const getStatus = (status) => {
        return EVENT_STATUS_META[status] || {
            label: status || "Chưa xác định",
            tone: "neutral",
        };
    };

    return (
        <>
            <div className="w-full min-w-0 overflow-hidden">
                <table className="data-table w-full table-fixed text-left text-sm text-gray-600">
                    <thead className="text-xs">
                        <tr>
                            <th className="w-12 px-3 py-4 sm:px-4">STT</th>
                            <th className="px-3 py-4 sm:px-4">
                                Tên sự kiện
                            </th>
                            <th className="hidden w-32 px-3 py-4 md:table-cell md:px-4">Danh mục</th>
                            <th className="hidden px-3 py-4 lg:table-cell lg:w-48 lg:px-4">
                                Địa điểm
                            </th>
                            <th className="hidden w-40 px-3 py-4 xl:table-cell xl:px-4">
                                Thời gian diễn ra
                            </th>
                            <th className="hidden w-32 px-3 py-4 lg:table-cell lg:px-4">
                                Sơ đồ ghế
                            </th>
                            <th className="w-28 px-3 py-4 sm:px-4">Trạng thái</th>
                            <th className="hidden w-20 px-3 py-4 sm:table-cell sm:px-4">Suất diễn</th>
                            <th className="w-36 px-2 py-4 text-center">
                                Thao tác
                            </th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                        {loading ? (
                            <tr>
                                <td
                                    colSpan={8}
                                    className="px-5 py-12 text-center"
                                >
                                    Đang tải danh sách sự kiện...
                                </td>
                            </tr>
                        ) : events.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={8}
                                    className="px-5 py-12 text-center"
                                >
                                    <p className="mb-2 font-medium text-gray-600">
                                        Chưa có sự kiện
                                    </p>

                                    <p className="text-gray-400">
                                        Không tìm thấy sự kiện phù hợp.
                                    </p>
                                </td>
                            </tr>
                        ) : (
                            events.map((event, index) => {
                                const status = getStatus(event.status);

                                return (
                                    <tr
                                        key={event.id}
                                        className="hover:bg-gray-50"
                                    >
                                        <td className="px-3 py-4 sm:px-4">
                                            {(currentPage - 1) * pageSize +
                                                index +
                                                1}
                                        </td>

                                        <td className="px-3 py-4 sm:px-4">
                                            <div className="truncate font-medium text-gray-900" title={event.name || ""}>
                                                {event.name || "Chưa cập nhật"}
                                            </div>
                                        </td>

                                        <td className="hidden truncate px-3 py-4 md:table-cell md:px-4">
                                            {event.category?.name ||
                                                event.categoryName ||
                                                "Chưa phân loại"}
                                        </td>

                                        <td className="hidden truncate px-3 py-4 lg:table-cell lg:px-4">
                                            {event.location || "Chưa cập nhật"}
                                        </td>

                                        <td className="hidden truncate px-3 py-4 xl:table-cell xl:px-4">
                                            {formatDate(event.startAt)}
                                        </td>

                                        <td className="hidden px-3 py-4 lg:table-cell lg:px-4">
                                            {event.seatMap ? (
                                                <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">
                                                    {event.seatMap.name}
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1.5 rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-500">
                                                    Chưa gắn sơ đồ
                                                </span>
                                            )}
                                        </td>

                                        <td className="px-3 py-4 sm:px-4">
                                            <Badge tone={status.tone} size="md">
                                                {status.label}
                                            </Badge>
                                        </td>

                                        <td className="hidden px-3 py-4 sm:table-cell sm:px-4">
                                            {event._count?.sessions
                                                ? `${event._count.sessions} suất`
                                                : "Chưa có"}
                                        </td>

                                        <td className="px-2 py-4">
                                            <div className="flex items-center justify-center gap-1.5">
                                                <IconButton
                                                    icon="view"
                                                    variant="view"
                                                    title="Xem chi tiết"
                                                    onClick={() =>
                                                        handleView(event)
                                                    }
                                                />

                                                <IconButton
                                                    icon="edit"
                                                    variant="edit"
                                                    title="Chỉnh sửa"
                                                    onClick={() =>
                                                        handleEdit(event)
                                                    }
                                                />

                                                <IconButton
                                                    icon="delete"
                                                    variant="delete"
                                                    title="Xóa sự kiện"
                                                    onClick={() =>
                                                        handleDelete(event)
                                                    }
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {modalType === "view" && (
                <EventDetailModal
                    event={selectedEvent}
                    onClose={handleCloseModal}
                />
            )}

            {modalType === "edit" && (
                <EventFormModal
                    mode="edit"
                    event={selectedEvent}
                    categories={categories}
                    onClose={handleCloseModal}
                    onSuccess={handleSuccess}
                    onAlert={onAlert}
                    onManageSeatMaps={handleManageSeatMaps}
                    seatMapRefreshKey={seatMapRefreshKey}
                />
            )}

            {modalType === "delete" && (
                <EventDeleteModal
                    event={selectedEvent}
                    onClose={handleCloseModal}
                    onSuccess={handleSuccess}
                    onAlert={onAlert}
                />
            )}
        </>
    );
}

export default EventTable;