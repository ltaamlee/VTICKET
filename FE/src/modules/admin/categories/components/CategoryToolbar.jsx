import Button from "../../../../components/common/button/Button";
import SearchInput from "../../../../components/common/toolbar/SearchInput";
import Toolbar from "../../../../components/common/toolbar/Toolbar";

function CategoryToolbar({
    keyword,
    setKeyword,
    onReset,
}) {
    return (
        <Toolbar onReset={onReset}>
            <SearchInput
                value={keyword}
                onChange={setKeyword}
                placeholder="Tìm theo tên danh mục"
            />

        </Toolbar>
    );
}

export default CategoryToolbar;