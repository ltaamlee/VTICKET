import { Search } from "lucide-react";

function SearchInput({
    value,
    onChange,
    placeholder = "Tìm kiếm...",
    className = "",
    ...props
}) {
    return (
        <div className={`relative w-full min-w-0 max-w-full ${className}`}>
            <Search
                size={17}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-9 pr-4 text-sm text-gray-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                {...props}
            />
        </div>
    );
}

export default SearchInput;
