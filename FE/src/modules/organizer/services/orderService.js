import { apiRequest } from "../../../services/api";
import { buildQuery } from "../../../utils/query";

export function getOrganizerOrders(params = {}) {
    return apiRequest(`/organizer/orders${buildQuery(params)}`, { method: "GET" });
}

export function getOrganizerOrderDetail(orderId) {
    return apiRequest(`/organizer/orders/${orderId}`, { method: "GET" });
}
