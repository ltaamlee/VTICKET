import { useState } from "react";
import IconButton from "../../../components/common/button/IconButton";
import { TableStateRow } from "../../../components/common/table/TableState";
import DataCardList, { DataCard } from "../../../components/common/table/DataCardList";
import EventDetailModal from "../../organizer/events/modals/EventDetailModal";
import { useAlert } from "../../../contexts/AlertContext";
import { StatusBadge } from "../../../components/common/badge/Badge";
import { EVENT_STATUS_META } from "../../../constants/eventStatus";

function EventTable({
    events = [],
    loading = false,
    currentPage = 1,
    pageSize = 10,
    onApprove,
    onReject,
    onSuspend,
    onRestore,
    onCancel,
}) {
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [modalType, setModalType] = useState(null);
    const { showAlert } = useAlert();

    const eventList = Array.isArray(events)
        ? events
        : Array.isArray(events?.events)
            ? events.events
            : [];

    const handleView = (event) => {
        setSelectedEvent(event);
        setModalType("detail");
    };

    const handleCloseModal = () => {
        setSelectedEvent(null);
        setModalType(null);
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

    const getOrganizerName = (event) =>
        event.organizer?.organizerProfile?.organizationName ||
        event.organizer?.profile?.fullName ||
        event.organizer?.username ||
        "—";

    return (
        <>
            <DataCardList
                items={eventList}
                loading={loading}
                loadingTitle="Đang tải danh sách sự kiện..."
                emptyTitle="Chưa có dữ liệu sự kiện"
                emptyDescription="Không tìm thấy sự kiện phù hợp."
                renderItem={(event, index) => (
                    <DataCard
                        key={event.id || event._id || index}
                        index={(currentPage - 1) * pageSize + index + 1}
                        title={event.name || "Chưa cập nhật"}
                        subtitle={event.location || "—"}
                        badges={
                            <StatusBadge
                                status={event.status}
                                meta={EVENT_STATUS_META}
                                size="md"
                            />
                        }
                        fields={[
                            { key: "organizer", label: "Ban tổ chức", value: getOrganizerName(event) },
                            { key: "email", label: "Email", value: event.organizer?.email || "—" },
                            { key: "category", label: "Danh mục", value: event.category?.name || "—" },
                            { key: "start", label: "Bắt đầu", value: formatDate(event.startAt) },
                            { key: "end", label: "Kết thúc", value: formatDate(event.endAt) },
                        ]}
                        actions={
                            <>
                                <IconButton
                                    icon="view"
                                    variant="view"
                                    title="Xem chi tiết"
                                    onClick={() => handleView(event)}
                                />
                                {event.status === "PENDING" && (
                                    <>
                                        <IconButton
                                            icon="approve"
                                            variant="approve"
                                            title="Duyệt"
                                            onClick={() => onApprove?.(event)}
                                        />
                                        <IconButton
                                            icon="reject"
                                            variant="reject"
                                            title="Từ chối"
                                            onClick={() => onReject?.(event)}
                                        />
                                    </>
                                )}
                                {event.status === "APPROVED" && (
                                    <>
                                        <IconButton
                                            icon="lock"
                                            variant="suspend"
                                            title="Khóa sự kiện"
                                            onClick={() => onSuspend?.(event)}
                                        />
                                        <IconButton
                                            icon="delete"
                                            variant="delete"
                                            title="Hủy sự kiện"
                                            onClick={() => onCancel?.(event)}
                                        />
                                    </>
                                )}
                                {event.status === "SUSPENDED" && (
                                    <IconButton
                                        icon="unlock"
                                        variant="restore"
                                        title="Mở khóa"
                                        onClick={() => onRestore?.(event)}
                                    />
                                )}
                            </>
                        }
                    />
                )}
            />

            <div className="table-shell hidden md:block">
                <table className="admin-table w-full min-w-[760px] table-fixed text-left text-sm text-gray-900">
                    <thead className="text-xs">
                        <tr>
                            <th className="w-12 px-3 py-4 sm:px-4">STT</th>
                            <th className="px-3 py-4 sm:px-4">
                                Tên sự kiện
                            </th>
                            <th className="hidden px-3 py-4 md:table-cell md:w-52 md:px-4">Ban tổ chức</th>
                            <th className="hidden w-28 px-3 py-4 lg:table-cell lg:px-4">Danh mục</th>
                            <th className="hidden w-36 px-3 py-4 md:table-cell md:px-4">
                                Thời gian
                            </th>
                            <th className="w-28 px-3 py-4 sm:px-4">Trạng thái</th>
                            <th className="w-36 px-2 py-4 text-center">
                                Thao tác
                            </th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                        {loading ? (
                            <TableStateRow colSpan={7} state="loading" title="Đang tải danh sách sự kiện..." />
                        ) : eventList.length === 0 ? (
                            <TableStateRow
                                colSpan={7}
                                state="empty"
                                title="Chưa có dữ liệu sự kiện"
                                description="Không tìm thấy sự kiện phù hợp."
                            />
                        ) : (
                            eventList.map((event, index) => {
                                return (
                                    <tr
                                        key={event.id || event._id || index}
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
                                            <div className="mt-1 truncate text-xs text-gray-500">
                                                {event.location || "—"}
                                            </div>
                                        </td>

                                        <td className="hidden px-3 py-4 md:table-cell md:px-4">
                                            <p className="truncate font-medium text-gray-700">
                                                {getOrganizerName(event)}
                                            </p>
                                            <p className="mt-1 truncate text-xs text-gray-500">
                                                {event.organizer?.email || "—"}
                                            </p>
                                        </td>

                                        <td className="hidden truncate px-3 py-4 lg:table-cell lg:px-4">
                                            {event.category?.name || "—"}
                                        </td>

                                        <td className="hidden px-3 py-4 md:table-cell md:px-4">
                                            <div className="truncate">{formatDate(event.startAt)}</div>
                                            <div className="mt-1 truncate text-xs text-gray-500">
                                                {formatDate(event.endAt)}
                                            </div>
                                        </td>

                                        <td className="px-3 py-4 sm:px-4">
                                            <StatusBadge
                                                status={event.status}
                                                meta={EVENT_STATUS_META}
                                                size="md"
                                            />
                                        </td>

                                        <td className="px-2 py-4">
                                            <div className="flex items-center justify-center gap-1.5">
                                                <IconButton
                                                    icon="view"
                                                    variant="view"
                                                    title="Xem chi tiết"
                                                    onClick={() => handleView(event)}
                                                />

                                                {event.status === "PENDING" && (
                                                    <>
                                                        <IconButton
                                                            icon="approve"
                                                            variant="approve"
                                                            title="Duyệt"
                                                            onClick={() => onApprove?.(event)}
                                                        />

                                                        <IconButton
                                                            icon="reject"
                                                            variant="reject"
                                                            title="Từ chối"
                                                            onClick={() => onReject?.(event)}
                                                        />
                                                    </>
                                                )}

                                                {event.status === "APPROVED" && (
                                                    <>
                                                        <IconButton
                                                            icon="lock"
                                                            variant="suspend"
                                                            title="Khóa sự kiện"
                                                            onClick={() => onSuspend?.(event)}
                                                        />

                                                        <IconButton
                                                            icon="delete"
                                                            variant="delete"
                                                            title="Hủy sự kiện"
                                                            onClick={() => onCancel?.(event)}
                                                        />
                                                    </>
                                                )}

                                                {event.status === "SUSPENDED" && (
                                                    <IconButton
                                                        icon="unlock"
                                                        variant="restore"
                                                        title="Mở khóa"
                                                        onClick={() => onRestore?.(event)}
                                                    />
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {modalType === "detail" && selectedEvent && (
                <EventDetailModal
                    event={selectedEvent}
                    onClose={handleCloseModal}
                    onAlert={(type, message) =>
                        showAlert(type === "error" ? "error" : "info", message)
                    }
                    onApprove={() => {
                        handleCloseModal();
                        onApprove?.(selectedEvent);
                    }}
                    onReject={() => {
                        handleCloseModal();
                        onReject?.(selectedEvent);
                    }}
                    showSubmit={false}
                    scope="admin"
                />
            )}
        </>
    );
}

export default EventTable;