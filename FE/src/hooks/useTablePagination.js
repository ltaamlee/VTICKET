import { useEffect, useMemo, useState } from "react";

import { useDefaultPageSize } from "./useDefaultPageSize";

/**
 * Phân trang phía client cho các bảng dữ liệu đã tải đủ về FE
 * (bảng trong báo cáo, danh sách diễn đàn, chi tiết theo loại vé...).
 *
 * @param {Array} items - Toàn bộ dòng của bảng.
 * @param {{ pageSize?: number }} [options] - Ghi đè số dòng mỗi trang.
 * @returns {{ items: Array, page: number, setPage: Function, totalPages: number, pageSize: number, offset: number }}
 */
export function useTablePagination(items = [], { pageSize } = {}) {
    const defaultPageSize = useDefaultPageSize();
    const size = Math.max(1, Number(pageSize) || defaultPageSize);
    const rows = Array.isArray(items) ? items : [];

    const [page, setPage] = useState(1);
    const totalPages = Math.max(1, Math.ceil(rows.length / size));
    const currentPage = Math.min(Math.max(1, page), totalPages);

    useEffect(() => {
        if (page > totalPages) setPage(totalPages);
    }, [page, totalPages]);

    const visibleItems = useMemo(
        () => rows.slice((currentPage - 1) * size, currentPage * size),
        [rows, currentPage, size]
    );

    return {
        items: visibleItems,
        page: currentPage,
        setPage,
        totalPages,
        pageSize: size,
        offset: (currentPage - 1) * size,
    };
}

export default useTablePagination;
