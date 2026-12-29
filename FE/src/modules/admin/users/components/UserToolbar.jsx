import Toolbar from "../../../../components/common/toolbar/Toolbar";
import SearchInput from "../../../../components/common/toolbar/SearchInput";
import SelectFilter from "../../../../components/common/toolbar/SelectFilter";

const ROLE_OPTIONS = [
    { value: "USER", label: "Khách hàng" },
    { value: "ORGANIZER", label: "Ban tổ chức" },
];

const STATUS_OPTIONS = [
    { value: "ACTIVE", label: "Đã kích hoạt" },
    { value: "INACTIVE", label: "Chưa kích hoạt" },
    { value: "BANNED", label: "Bị khóa" },
];

function UserToolbar({ keyword, setKeyword, role, setRole, status, setStatus, onReset }) {
    return (
        <Toolbar onReset={onReset}>
            <SearchInput
                value={keyword}
                onChange={setKeyword}
                placeholder="Tìm theo email hoặc tên tài khoản..."
            />

            <SelectFilter
                value={role}
                onChange={setRole}
                options={ROLE_OPTIONS}
                placeholder="Tất cả vai trò"
            />

            <SelectFilter
                value={status}
                onChange={setStatus}
                options={STATUS_OPTIONS}
                placeholder="Tất cả trạng thái"
            />
        </Toolbar>
    );
}

export default UserToolbar;
