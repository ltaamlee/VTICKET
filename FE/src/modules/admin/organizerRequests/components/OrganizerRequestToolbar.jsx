import Toolbar from "../../../../components/common/toolbar/Toolbar";
import SearchInput from "../../../../components/common/toolbar/SearchInput";
import SelectFilter from "../../../../components/common/toolbar/SelectFilter";

const STATUS_OPTIONS = [
    { value: "PENDING", label: "Chờ xét duyệt" },
    { value: "APPROVED", label: "Đã phê duyệt" },
    { value: "REJECTED", label: "Đã từ chối" },
    { value: "CANCELLED", label: "Đã hủy" },
];

export default function OrganizerRequestToolbar({
    searchInput,
    onSearchInputChange,
    statusFilter,
    onStatusFilterChange,
    onResetFilters,
}) {
    return (
        <Toolbar onReset={onResetFilters}>
            <SearchInput
                value={searchInput}
                onChange={onSearchInputChange}
                placeholder="Tìm theo tên tổ chức, email, số điện thoại..."
            />

            <SelectFilter
                value={statusFilter}
                onChange={onStatusFilterChange}
                options={STATUS_OPTIONS}
                placeholder="Tất cả trạng thái"
            />
        </Toolbar>
    );
}
