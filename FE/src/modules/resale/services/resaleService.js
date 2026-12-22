import { apiRequest } from "../../../services/api";
import { buildQuery } from "../../../utils/query";

export function listResaleListings(queryParams = {}) {
    return apiRequest(`/resales${buildQuery(queryParams)}`, { method: "GET" });
}

export function listResaleEvents(queryParams = {}) {
    return apiRequest(`/resales/events${buildQuery(queryParams)}`, { method: "GET" });
}

export function getResaleListing(id) {
    return apiRequest(`/resales/${encodeURIComponent(id)}`, { method: "GET" });
}

export function getResaleListingDetail(id) {
    return apiRequest(`/resales/${encodeURIComponent(id)}/detail`, { method: "GET" });
}

export function getResaleListingHistory(id) {
    return apiRequest(`/resales/${encodeURIComponent(id)}/history`, { method: "GET" });
}

export function listMySellableTickets(queryParams = {}) {
    return apiRequest(`/resales/tickets/mine${buildQuery(queryParams)}`, { method: "GET" });
}

export function listMyOwnedTickets(queryParams = {}) {
    return apiRequest(`/resales/tickets/owned${buildQuery(queryParams)}`, { method: "GET" });
}

export function listMyResales(queryParams = {}) {
    return apiRequest(`/resales/mine${buildQuery(queryParams)}`, { method: "GET" });
}

export function listMyPurchases(queryParams = {}) {
    return apiRequest(`/resales/purchases${buildQuery(queryParams)}`, { method: "GET" });
}

export function createResaleListing(payload) {
    return apiRequest("/resales", { method: "POST", body: JSON.stringify(payload) });
}

export function cancelResaleListing(id) {
    return apiRequest(`/resales/${encodeURIComponent(id)}/cancel`, { method: "POST" });
}

export function purchaseResaleListing(id) {
    return apiRequest(`/resales/${encodeURIComponent(id)}/purchase`, { method: "POST" });
}

export function getResalePurchaseOrder(orderId, options = {}) {
    return apiRequest(`/resales/orders/${encodeURIComponent(orderId)}${options.sync ? "?sync=1" : ""}`, { method: "GET" });
}

export function checkoutResalePurchaseOrder(orderId) {
    return apiRequest(`/resales/orders/${encodeURIComponent(orderId)}/checkout`, { method: "POST" });
}

export function cancelResalePurchaseOrder(orderId, options = {}) {
    return apiRequest(`/resales/orders/${encodeURIComponent(orderId)}/cancel`, {
        method: "POST",
        keepalive: options.keepalive,
    });
}
