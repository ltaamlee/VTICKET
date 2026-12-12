import { useState } from "react";
import IconButton from "../../../../components/common/button/IconButton";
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

    const getRoleStyle = (roleName) => {
        switch (roleName) {
            case "ADMIN":
                return "bg-purple-100 text-purple-700";
            case "ORGANIZER":
                return "bg-blue-100 text-blue-700";
            case "USER":
                return "bg-yellow-100 text-yellow-700";
            default:
                return "bg-gray-100 text-gray-700";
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

    const getStatusStyle = (status) => {
        switch (status) {
            case "ACTIVE":
                return "bg-green-100 text-green-700";
            case "INACTIVE":
                return "bg-yellow-100 text-orange-700";
            case "BANNED":
                return "bg-red-100 text-red-700";
            default:
                return "bg-gray-100 text-gray-700";
        }
    };

    return (
        <>
            <div className="w-full min-w-0 overflow-hidden">
                <table className="admin-table w-full table-fixed text-left text-sm text-gray-900">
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
                            <tr>
                                <td
                                    colSpan={6}
                                    className="px-5 py-12 text-center"
                                >
                                    Đang tải danh sách tài khoản...
                                </td>
                            </tr>
                        ) : users.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={6}
                                    className="px-5 py-12 text-center"
                                >
                                    <p className="mb-2 font-medium text-gray-600">
                                        Chưa có dữ liệu tài khoản
                                    </p>
                                    <p className="text-gray-400">
                                        Không tìm thấy tài khoản phù hợp.
                                    </p>
                                </td>
                            </tr>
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
                                            <span
                                                className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${getRoleStyle(roleName)}`}
                                            >
                                                {getRoleName(roleName)}
                                            </span>
                                        </td>

                                        <td className="hidden px-3 py-4 sm:table-cell sm:px-4">
                                            <span
                                                className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${getStatusStyle(user.status)}`}
                                            >
                                                {getStatusName(user.status)}
                                            </span>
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