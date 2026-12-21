import { apiRequest } from "../../../services/api";
import { buildQuery } from "../../../utils/query";

export function getAdminResaleFilters() {
    return apiRequest("/admin/resales/filters", { method: "GET" });
}

export function getAdminResaleOverview() {
    return apiRequest("/admin/resales/overview", { method: "GET" });
}

export function getAdminResaleListings(query = {}) {
    return apiRequest(`/admin/resales${buildQuery(query)}`, { method: "GET" });
}

export function getAdminResaleListing(id) {
    return apiRequest(`/admin/resales/${encodeURIComponent(id)}`, { method: "GET" });
}

export function getAdminResaleHistory(id) {
    return apiRequest(`/admin/resales/${encodeURIComponent(id)}/history`, { method: "GET" });
}

export function hideAdminResaleListing(id, payload = {}) {
    return apiRequest(`/admin/resales/${encodeURIComponent(id)}/hide`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}

export function restoreAdminResaleListing(id, payload = {}) {
    return apiRequest(`/admin/resales/${encodeURIComponent(id)}/restore`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}
