import { apiRequest } from "../../../services/api";

export function startBookingSession(eventId) {
    return apiRequest("/orders/booking-session", { method: "POST", body: JSON.stringify({ eventId }) });
}

export function createOrder(data) {
    return apiRequest("/orders", { method: "POST", body: JSON.stringify(data) });
}

export function getOrder(id, options = {}) {
    const query = options.sync ? "?sync=1" : "";
    return apiRequest(`/orders/${encodeURIComponent(id)}${query}`);
}

export function cancelOrder(id) {
    return apiRequest(`/orders/${encodeURIComponent(id)}/cancel`, { method: "POST" });
}

export function listOrders(page = 1, pageSize) {
    const params = new URLSearchParams({ page: String(page) });
    if (pageSize !== undefined && pageSize !== null && pageSize !== "") {
        params.set("pageSize", String(pageSize));
    }
    return apiRequest(`/orders?${params.toString()}`);
}

export function createCheckout(id) {
    return apiRequest(`/orders/${encodeURIComponent(id)}/checkout`, { method: "POST" });
}

export function payOrderWithWallet(id) {
    return apiRequest(`/orders/${encodeURIComponent(id)}/pay-with-wallet`, { method: "POST" });
}
