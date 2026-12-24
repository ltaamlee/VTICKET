import { apiRequest } from "../../../services/api";

export function getCategories({ page = 1, pageSize } = {}) {
    const params = new URLSearchParams({ page: String(page) });
    if (pageSize !== undefined && pageSize !== null && pageSize !== "") {
        params.set("pageSize", String(pageSize));
    }

    return apiRequest(`/organizer/categories?${params.toString()}`, {
        method: "GET",
    });
}