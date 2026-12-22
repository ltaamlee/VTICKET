import { apiRequest } from "../../../services/api";
import { buildQuery } from "../../../utils/query";

export function getAdminOrders(params = {}) {
    return apiRequest(`/admin/orders${buildQuery(params)}`, { method: "GET" });
}

export function getAdminOrderDetail(orderId) {
    return apiRequest(`/admin/orders/${orderId}`, { method: "GET" });
}
