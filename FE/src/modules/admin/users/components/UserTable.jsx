import { useState } from "react";
import IconButton from "../../../../components/common/button/IconButton";
import { Badge } from "../../../../components/common/badge/Badge";
import { TableStateRow } from "../../../../components/common/table/TableState";
import DataCardList, { DataCard } from "../../../../components/common/table/DataCardList";
import UserDetailModal from "../modals/UserDetailModal";
import UserEditModal from "../modals/UserEditModal";
import UserDeleteModal from "../modals/UserDeleteModal";

function UserTable({
    users = [],
    loading = false,
    currentPage = 1,
    pageSize = 10,
    onRefresh,
    onAlert,
}) {
    const [selectedUser, setSelectedUser] = useState(null);
    const [modalType, setModalType] = useState(null);

    const handleView = (user) => {
        setSelectedUser(user);
        setModalType("view");
    };

    const handleEdit = (user) => {
        setSelectedUser(user);
        setModalType("edit");
    };

    const handleDelete = (user) => {
        setSelectedUser(user);
        setModalType("delete");
    };

    const handleCloseModal = () => {
        setSelectedUser(null);
        setModalType(null);
    };

    const handleSuccess = (message) => {
        handleCloseModal();
        onRefresh?.();
        onAlert?.("success", message);
    };

    const getRoleName = (roleName) => {
        switch (roleName) {
            case "ADMIN":
                return "Admin";
            case "ORGANIZER":
                return "Ban tổ chức";
            case "USER":
                return "Khách hàng";
            default:
                return "Chưa xác định";
        }
    };

    const getRoleTone = (roleName) => {
        switch (roleName) {
            case "ADMIN":
                return "purple";
            case "ORGANIZER":
                return "info";
            case "USER":
                return "warning";
            default:
                return "neutral";
        }
    };

    const getStatusName = (status) => {
        switch (status) {
            case "ACTIVE":
                return "Đã kích hoạt";
            case "INACTIVE":
                return "Chưa kích hoạt";
            case "BANNED":
                return "Bị khóa";
            default:
                return status || "Chưa xác định";
        }
    };

    const getStatusTone = (status) => {
        switch (status) {
            case "ACTIVE":
                return "success";
            case "INACTIVE":
                return "warning";
            case "BANNED":
                return "danger";
            default:
                return "neutral";
        }
    };

    return (
        <>
            <DataCardList
                items={users}
                loading={loading}
                loadingTitle="Đang tải danh sách tài khoản..."
                emptyTitle="Chưa có dữ liệu tài khoản"
                emptyDescription="Không tìm thấy tài khoản phù hợp."
                renderItem={(user, index) => {
                    const roleName = user.role?.roleName;

                    return (
                        <DataCard
                            key={user.id}
                            index={(currentPage - 1) * pageSize + index + 1}
                            title={user.profile?.fullName || "Chưa cập nhật"}
                            subtitle={user.email}
                            badges={
                                <>
                                    <Badge tone={getRoleTone(roleName)}>
                                        {getRoleName(roleName)}
                                    </Badge>
                                    <Badge tone={getStatusTone(user.status)}>
                                        {getStatusName(user.status)}
                                    </Badge>
                                </>
                            }
                            fields={[
                                { key: "id", label: "ID", value: user.id, className: "col-span-2" },
                            ]}
                            actions={
                                <>
                                    <IconButton
                                        icon="view"
                                        variant="view"
                                        title="Xem chi tiết"
                                        onClick={() => handleView(user)}
                                    />
                                    <IconButton
                                        icon="edit"
                                        variant="edit"
                                        title="Chỉnh sửa"
                                        onClick={() => handleEdit(user)}
                                    />
                                    <IconButton
                                        icon="delete"
                                        variant="delete"
                                        title="Xóa"
                                        onClick={() => handleDelete(user)}
                                    />
                                </>
                            }
                        />
                    );
                }}
            />

            <div className="table-shell hidden md:block">
                <table className="admin-table w-full min-w-[640px] table-fixed text-left text-sm text-gray-900">
                    <thead className="text-xs">
                        <tr>
                            <th className="w-12 px-3 py-4 sm:px-4">STT</th>
                            <th className="px-3 py-4 sm:px-4">Tài khoản</th>
                            <th className="hidden px-3 py-4 md:table-cell md:w-56 md:px-4">Email</th>
                            <th className="w-28 px-3 py-4 sm:px-4">Vai trò</th>
                            <th className="hidden w-28 px-3 py-4 sm:table-cell sm:px-4">Trạng thái</th>
                            <th className="w-32 px-2 py-4 text-center">
                                Thao tác
                            </th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                        {loading ? (
                            <TableStateRow colSpan={6} state="loading" title="Đang tải danh sách tài khoản..." />
                        ) : users.length === 0 ? (
                            <TableStateRow
                                colSpan={6}
                                state="empty"
                                title="Chưa có dữ liệu tài khoản"
                                description="Không tìm thấy tài khoản phù hợp."
                            />
                        ) : (
                            users.map((user, index) => {
                                const roleName = user.role?.roleName;

                                return (
                                    <tr
                                        key={user.id}
                                        className="hover:bg-gray-50"
                                    >
                                        <td className="px-3 py-4 sm:px-4">
                                            {(currentPage - 1) * pageSize + index + 1}
                                        </td>

                                        <td className="px-3 py-4 sm:px-4">
                                            <div className="truncate font-medium text-gray-900">
                                                {user.profile?.fullName || "Chưa cập nhật"}
                                            </div>
                                            <div className="mt-1 truncate text-xs text-gray-400 md:hidden">
                                                {user.email}
                                            </div>
                                            <div className="mt-1 hidden truncate text-xs text-gray-400 md:block">
                                                ID: {user.id}
                                            </div>
                                        </td>

                                        <td className="hidden truncate px-3 py-4 md:table-cell md:px-4">
                                            {user.email}
                                        </td>

                                        <td className="px-3 py-4 sm:px-4">
                                            <Badge tone={getRoleTone(roleName)}>
                                                {getRoleName(roleName)}
                                            </Badge>
                                        </td>

                                        <td className="hidden px-3 py-4 sm:table-cell sm:px-4">
                                            <Badge tone={getStatusTone(user.status)}>
                                                {getStatusName(user.status)}
                                            </Badge>
                                        </td>

                                        <td className="px-2 py-4">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <IconButton
                                                    icon="view"
                                                    variant="view"
                                                    title="Xem chi tiết"
                                                    onClick={() => handleView(user)}
                                                />

                                                <IconButton
                                                    icon="edit"
                                                    variant="edit"
                                                    title="Chỉnh sửa"
                                                    onClick={() => handleEdit(user)}
                                                />

                                                <IconButton
                                                    icon="delete"
                                                    variant="delete"
                                                    title="Xóa"
                                                    onClick={() => handleDelete(user)}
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
                <UserDetailModal
                    user={selectedUser}
                    onClose={handleCloseModal}
                    onSuccess={handleSuccess}
                />
            )}

            {modalType === "edit" && (
                <UserEditModal
                    user={selectedUser}
                    onClose={handleCloseModal}
                    onSuccess={handleSuccess}
                />
            )}

            {modalType === "delete" && (
                <UserDeleteModal
                    user={selectedUser}
                    onClose={handleCloseModal}
                    onSuccess={handleSuccess}
                    onAlert={onAlert}
                />
            )}
        </>
    );
}

export default UserTable;