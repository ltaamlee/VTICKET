import Toolbar from "../../../../components/common/toolbar/Toolbar";
import SearchInput from "../../../../components/common/toolbar/SearchInput";
import SelectFilter from "../../../../components/common/toolbar/SelectFilter";

const ROLE_OPTIONS = [
    { value: "USER", label: "Khách hàng" },
    { value: "ORGANIZER", label: "Ban tổ chức" },
];

function UserToolbar({ keyword, setKeyword, role, setRole, onReset }) {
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
        </Toolbar>
    );
}

export default UserToolbar;
