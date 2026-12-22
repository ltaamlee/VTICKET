import { apiRequest } from "../../../services/api";

export function getCategories({ page = 1, pageSize = 10 } = {}) {
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });

    return apiRequest(`/organizer/categories?${params.toString()}`, {
        method: "GET",
    });
}