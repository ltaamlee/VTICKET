import { useEffect, useState } from "react";

/**
 * Trả về giá trị sau một khoảng trễ (mặc định 400ms).
 * Dùng để tìm kiếm / lọc tức thời mà không gọi API ở mỗi lần gõ phím.
 */
export default function useDebouncedValue(value, delay = 400) {
    const [debounced, setDebounced] = useState(value);

    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(timer);
    }, [value, delay]);

    return debounced;
}
