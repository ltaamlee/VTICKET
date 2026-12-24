import Toolbar from "../../../components/common/toolbar/Toolbar";
import SearchInput from "../../../components/common/toolbar/SearchInput";
import SelectFilter from "../../../components/common/toolbar/SelectFilter";

const STATUS_OPTIONS = [
    { value: "DRAFT", label: "Bản nháp" },
    { value: "PENDING", label: "Chờ duyệt" },
    { value: "APPROVED", label: "Đã duyệt" },
    { value: "REJECTED", label: "Bị từ chối" },
    { value: "SUSPENDED", label: "Đang bị khóa" },
    { value: "CANCELLED", label: "Đã hủy" },
    { value: "ENDED", label: "Đã kết thúc" },
];

function EventToolbar({
    keyword,
    setKeyword,
    status,
    setStatus,
    categoryId,
    setCategoryId,
    categories = [],
    onReset,
}) {
    const categoryOptions = categories.map((category) => ({
        value: category.id,
        label: category.name,
    }));

    return (
        <Toolbar
            onReset={onReset}
            activeAdvancedCount={categoryId ? 1 : 0}
            advanced={
                <SelectFilter
                    value={categoryId}
                    onChange={setCategoryId}
                    options={categoryOptions}
                    placeholder="Tất cả danh mục"
                />
            }
        >
            <SearchInput
                value={keyword}
                onChange={setKeyword}
                placeholder="Tìm theo tên sự kiện, địa điểm..."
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

export default EventToolbar;
