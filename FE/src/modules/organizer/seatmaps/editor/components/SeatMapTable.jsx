import { useState } from "react";

import IconButton from "../../../../../components/common/button/IconButton";
import Pagination from "../../../../../components/common/Pagination";
import { TableStateRow } from "../../../../../components/common/table/TableState";
import DataCardList, { DataCard } from "../../../../../components/common/table/DataCardList";

import { useDefaultPageSize } from "../../../../../hooks/useDefaultPageSize";

function SeatMapTable({
    seatMaps = [],
    loading = false,
    onEdit,
    onDuplicate,
    onDelete,
}) {
    const PAGE_SIZE = useDefaultPageSize();
    const [page, setPage] = useState(1);
    const totalPages = Math.max(1, Math.ceil(seatMaps.length / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);
    const visibleSeatMaps = seatMaps.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    );

    const getStatus = (status) => {
        const statusMap = {
            DRAFT: {
                label: "Bản nháp",
                className: "bg-gray-100 text-gray-700",
            },
            READY: {
                label: "Sẵn sàng",
                className: "bg-green-100 text-green-700",
            },
            ARCHIVED: {
                label: "Đã lưu trữ",
                className: "bg-orange-100 text-orange-700",
            },
        };

        return statusMap[status] || {
            label: status || "Chưa xác định",
            className: "bg-gray-100 text-gray-600",
        };
    };

    return (
        <>
            <DataCardList
                items={visibleSeatMaps}
                loading={loading}
                loadingTitle="Đang tải danh sách sơ đồ ghế..."
                emptyTitle="Chưa có sơ đồ ghế nào"
                emptyDescription="Tạo sơ đồ ghế trước, sau đó gắn vào sự kiện."
                renderItem={(seatMap, index) => {
                    const status = getStatus(seatMap.status);

                    return (
                        <DataCard
                            key={seatMap.id}
                            index={(currentPage - 1) * PAGE_SIZE + index + 1}
                            title={seatMap.name}
                            badges={
                                <span
                                    className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${status.className}`}
                                >
                                    {status.label}
                                </span>
                            }
                            fields={[
                                {
                                    key: "zones",
                                    label: "Khu vực",
                                    value: `${seatMap.zoneCount || 0} khu vực`,
                                },
                                {
                                    key: "capacity",
                                    label: "Số chỗ",
                                    value: (
                                        seatMap.capacity ||
                                        seatMap.seatCount ||
                                        0
                                    ).toLocaleString("vi-VN"),
                                },
                                {
                                    key: "event",
                                    label: "Sự kiện đang dùng",
                                    value: seatMap.event?.name || "Chưa gắn",
                                    className: "col-span-2",
                                },
                            ]}
                            actions={
                                <>
                                    <IconButton
                                        icon="edit"
                                        variant="edit"
                                        title="Chỉnh sửa sơ đồ"
                                        onClick={() => onEdit?.(seatMap)}
                                    />
                                    <IconButton
                                        icon="copy"
                                        variant="copy"
                                        title="Nhân bản sơ đồ ghế"
                                        onClick={() => onDuplicate?.(seatMap)}
                                    />
                                    <IconButton
                                        icon="delete"
                                        variant="delete"
                                        title="Xóa sơ đồ"
                                        disabled={Boolean(seatMap.event)}
                                        onClick={() => onDelete?.(seatMap)}
                                    />
                                </>
                            }
                        />
                    );
                }}
            />

            <div className="table-shell hidden md:block">
            <table className="data-table w-full min-w-[680px] table-fixed text-left text-sm text-gray-600">
                <thead className="text-xs">
                    <tr>
                        <th className="w-12 px-3 py-4 sm:px-4">STT</th>
                        <th className="px-3 py-4 sm:px-4 lg:w-56">Tên sơ đồ</th>
                        <th className="hidden w-28 px-3 py-4 sm:table-cell sm:px-4">Khu vực</th>
                        <th className="hidden w-20 px-3 py-4 md:table-cell md:px-4">Số chỗ</th>
                        <th className="hidden px-3 py-4 lg:table-cell lg:px-4">Sự kiện đang dùng</th>
                        <th className="w-28 px-3 py-4 sm:px-4">Trạng thái</th>
                        <th className="w-28 px-2 py-4 text-center">
                            Thao tác
                        </th>
                    </tr>
                </thead>

                    <tbody className="divide-y divide-gray-100">
                        {loading ? (
                            <TableStateRow colSpan={7} state="loading" title="Đang tải danh sách sơ đồ ghế..." />
                        ) : seatMaps.length === 0 ? (
                            <TableStateRow
                                colSpan={7}
                                state="empty"
                                title="Chưa có sơ đồ ghế nào"
                                description="Tạo sơ đồ ghế trước, sau đó gắn vào sự kiện."
                            />
                        ) : (
                        visibleSeatMaps.map((seatMap, index) => {
                            const status = getStatus(seatMap.status);

                            return (
                                <tr
                                    key={seatMap.id}
                                    className="hover:bg-gray-50"
                                >
                                    <td className="px-3 py-4 sm:px-4">
                                        {(currentPage - 1) * PAGE_SIZE +
                                            index +
                                            1}
                                    </td>
                                    <td className="truncate px-3 py-4 sm:px-4">
                                        <div className="flex items-center gap-3">

                                            <div className="truncate font-medium text-gray-900">
                                                {seatMap.name}
                                            </div>
                                        </div>
                                    </td>

                                    <td className="hidden px-3 py-4 sm:table-cell sm:px-4">
                                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                                            {seatMap.zoneCount || 0} khu vực
                                        </span>
                                    </td>
                                    <td className="hidden px-3 py-4 md:table-cell md:px-4">
                                        {(
                                            seatMap.capacity ||
                                            seatMap.seatCount ||
                                            0
                                        ).toLocaleString("vi-VN")}
                                    </td>

                                    <td className="hidden truncate px-3 py-4 lg:table-cell lg:px-4" title={seatMap.event?.name || ""}>
                                        {seatMap.event ? (
                                            <span className="font-medium text-gray-800">
                                                {seatMap.event.name}
                                            </span>
                                        ) : (
                                            <span className="text-gray-400">
                                                Chưa gắn
                                            </span>
                                        )}
                                    </td>

                                    <td className="px-3 py-4 sm:px-4">
                                        <span
                                            className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${status.className}`}
                                        >
                                            {status.label}
                                        </span>
                                    </td>

                                    <td className="px-2 py-4">
                                        <div className="flex items-center justify-center gap-1.5">
                                            <IconButton
                                                icon="edit"
                                                variant="edit"
                                                title="Chỉnh sửa sơ đồ"
                                                onClick={() =>
                                                    onEdit?.(seatMap)
                                                }
                                            />

                                            <IconButton
                                                icon="copy"
                                                variant="copy"
                                                title="Nhân bản sơ đồ ghế"
                                                onClick={() =>
                                                    onDuplicate?.(seatMap)
                                                }
                                            />

                                            <IconButton
                                                icon="delete"
                                                variant="delete"
                                                title="Xóa sơ đồ"
                                                disabled={Boolean(
                                                    seatMap.event
                                                )}
                                                onClick={() =>
                                                    onDelete?.(seatMap)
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
            <Pagination
                page={currentPage}
                totalPages={totalPages}
                onPageChange={setPage}
            />
            </div>
        </>
    );
}

export default SeatMapTable;