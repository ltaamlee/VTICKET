import { apiRequest } from "../../../services/api";
import { buildQuery } from "../../../utils/query";

export function getOrganizerResaleFilters() {
    return apiRequest("/organizer/resales/filters");
}

export function getOrganizerResaleOverview() {
    return apiRequest("/organizer/resales/overview");
}

export function getOrganizerResaleListings(params = {}) {
    return apiRequest(`/organizer/resales${buildQuery(params)}`);
}

export function getOrganizerResaleListing(id) {
    return apiRequest(`/organizer/resales/${id}`);
}
