import { useState } from "react";

import IconButton from "../../../components/common/button/IconButton";
import { Badge } from "../../../components/common/badge/Badge";
import { TableStateRow } from "../../../components/common/table/TableState";
import DataCardList, { DataCard } from "../../../components/common/table/DataCardList";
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
            <DataCardList
                items={events}
                loading={loading}
                loadingTitle="Đang tải danh sách sự kiện..."
                emptyTitle="Chưa có sự kiện"
                emptyDescription="Không tìm thấy sự kiện phù hợp."
                renderItem={(event, index) => {
                    const status = getStatus(event.status);

                    return (
                        <DataCard
                            key={event.id}
                            index={(currentPage - 1) * pageSize + index + 1}
                            title={event.name || "Chưa cập nhật"}
                            subtitle={event.location || "Chưa cập nhật địa điểm"}
                            badges={
                                <Badge tone={status.tone} size="md">
                                    {status.label}
                                </Badge>
                            }
                            fields={[
                                {
                                    key: "category",
                                    label: "Danh mục",
                                    value:
                                        event.category?.name ||
                                        event.categoryName ||
                                        "Chưa phân loại",
                                },
                                {
                                    key: "time",
                                    label: "Thời gian",
                                    value: formatDate(event.startAt),
                                },
                                {
                                    key: "seatMap",
                                    label: "Sơ đồ ghế",
                                    value: event.seatMap?.name || "Chưa gắn sơ đồ",
                                },
                                {
                                    key: "sessions",
                                    label: "Suất diễn",
                                    value: event._count?.sessions
                                        ? `${event._count.sessions} suất`
                                        : "Chưa có",
                                },
                            ]}
                            actions={
                                <>
                                    <IconButton
                                        icon="view"
                                        variant="view"
                                        title="Xem chi tiết"
                                        onClick={() => handleView(event)}
                                    />
                                    <IconButton
                                        icon="edit"
                                        variant="edit"
                                        title="Chỉnh sửa"
                                        onClick={() => handleEdit(event)}
                                    />
                                    <IconButton
                                        icon="delete"
                                        variant="delete"
                                        title="Xóa sự kiện"
                                        onClick={() => handleDelete(event)}
                                    />
                                </>
                            }
                        />
                    );
                }}
            />

            <div className="table-shell hidden md:block">
                <table className="data-table w-full min-w-[820px] table-fixed text-left text-sm text-gray-600">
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
                            <TableStateRow colSpan={9} state="loading" title="Đang tải danh sách sự kiện..." />
                        ) : events.length === 0 ? (
                            <TableStateRow
                                colSpan={9}
                                state="empty"
                                title="Chưa có sự kiện"
                                description="Không tìm thấy sự kiện phù hợp."
                            />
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