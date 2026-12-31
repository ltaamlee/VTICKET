import { apiRequest } from "../../../services/api";
import { uploadImage } from "../../../services/upload";

export function getEvents({ page = 1, pageSize, keyword = "", status = "", categoryId = "", approvedOnly = false } = {}) {
    const params = new URLSearchParams({
        page: String(page),
        keyword,
        status,
        categoryId,
    });
    if (pageSize !== undefined && pageSize !== null && pageSize !== "") {
        params.set("pageSize", String(pageSize));
    }
    if (approvedOnly) params.set("approvedOnly", "true");

    return apiRequest(`/organizer/events?${params.toString()}`, {
        method: "GET",
    });
}

export function getEventStats() {
    return apiRequest("/organizer/events/stats", {
        method: "GET",
    });
}

export function getEventDetail(id) {
    return apiRequest(`/organizer/events/${id}`, {
        method: "GET",
    });
}

export function createEvent(data) {
    return apiRequest("/organizer/events", {
        method: "POST",
        body: JSON.stringify(data),
    });
}

export function updateEvent(id, data) {
    return apiRequest(`/organizer/events/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
    });
}

export function syncTicketTiers(eventId, ticketTiers) {
    return apiRequest(`/organizer/events/${eventId}/ticket-tiers`, {
        method: "PUT",
        body: JSON.stringify({ ticketTiers }),
    });
}

export function updateEventResaleConfig(id, data) {
    return apiRequest(`/organizer/events/${id}/resale`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });
}

export function deleteEvent(id) {
    return apiRequest(`/organizer/events/${id}`, {
        method: "DELETE",
    });
}

export function uploadEventImage(file, folder = "vticket/events") {
    return uploadImage(file, folder);
}

export function submitEvent(id) {
    return apiRequest(`/organizer/events/${id}/submit`, {
        method: "PATCH",
    });
}