/**
 * Select lọc dùng chung cho các toolbar (trạng thái, danh mục, vai trò...).
 *
 * @param {Object} props
 * @param {string} props.value
 * @param {(value: string) => void} props.onChange
 * @param {{ value: string, label: string }[]} props.options
 * @param {string} [props.placeholder] - Option rỗng đầu tiên (mặc định "Tất cả").
 * @param {string} [props.className]
 */
function SelectFilter({
    value,
    onChange,
    options = [],
    placeholder = "Tất cả",
    className = "",
    ...props
}) {
    return (
        <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={`w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-auto sm:min-w-[11rem] ${className}`}
            {...props}
        >
            <option value="">{placeholder}</option>
            {options.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </select>
    );
}

export default SelectFilter;
