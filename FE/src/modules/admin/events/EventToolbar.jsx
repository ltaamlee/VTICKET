import Toolbar from "../../../components/common/toolbar/Toolbar";
import SearchInput from "../../../components/common/toolbar/SearchInput";
import SelectFilter from "../../../components/common/toolbar/SelectFilter";

const STATUS_OPTIONS = [
    { value: "PENDING", label: "Chờ duyệt" },
    { value: "APPROVED", label: "Đã duyệt" },
    { value: "REJECTED", label: "Bị từ chối" },
    { value: "SUSPENDED", label: "Đang bị khóa" },
    { value: "CANCELLED", label: "Đã hủy" },
    { value: "ENDED", label: "Đã kết thúc" },
];

export default function EventToolbar({
    keyword,
    status,
    categoryId,
    organizerId,
    categories = [],
    organizers = [],
    onKeywordChange,
    onStatusChange,
    onCategoryChange,
    onOrganizerChange,
    onReset,
}) {
    const categoryOptions = categories.map((category) => ({
        value: category.id,
        label: category.name,
    }));

    const organizerOptions = organizers.map((organizer) => ({
        value: organizer.id,
        label:
            organizer.organizerProfile?.organizationName ||
            organizer.profile?.fullName ||
            organizer.username ||
            organizer.email,
    }));

    return (
        <Toolbar
            onReset={onReset}
            activeAdvancedCount={[categoryId, organizerId].filter(Boolean).length}
            advanced={
                <>
                    <SelectFilter
                        value={categoryId}
                        onChange={onCategoryChange}
                        options={categoryOptions}
                        placeholder="Tất cả danh mục"
                    />

                    <SelectFilter
                        value={organizerId}
                        onChange={onOrganizerChange}
                        options={organizerOptions}
                        placeholder="Tất cả ban tổ chức"
                    />
                </>
            }
        >
            <SearchInput
                value={keyword}
                onChange={onKeywordChange}
                placeholder="Tìm theo tên sự kiện, địa điểm..."
            />

            <SelectFilter
                value={status}
                onChange={onStatusChange}
                options={STATUS_OPTIONS}
                placeholder="Tất cả trạng thái"
            />
        </Toolbar>
    );
}
