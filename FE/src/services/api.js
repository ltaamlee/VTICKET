const API_URL = import.meta.env.VITE_API_URL;

const AUTH_NO_REFRESH_ENDPOINTS = new Set([
    "/auth/login",
    "/auth/register",
    "/auth/google-login",
    "/auth/refresh-token",
    "/auth/logout",
    "/auth/verify-otp",
    "/auth/resend-otp",
    "/auth/forgot-password",
    "/auth/reset-password",
]);

let refreshPromise = null;

async function refreshAccessToken() {
    if (!refreshPromise) {
        refreshPromise = (async () => {
            const response = await fetch(`${API_URL}/auth/refresh-token`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                },
            });

            if (!response.ok) {
                throw new Error("Phiên đăng nhập đã hết hạn");
            }

            const payload = await response.json();
            const newToken = payload?.data?.token;
            const user = payload?.data?.user;

            if (!newToken) {
                throw new Error("Không nhận được access token mới");
            }

            localStorage.setItem("token", newToken);
            if (user) {
                localStorage.setItem("user", JSON.stringify(user));
            }

            window.dispatchEvent(
                new CustomEvent("auth:token-refreshed", {
                    detail: { token: newToken, user },
                })
            );

            return newToken;
        })().finally(() => {
            refreshPromise = null;
        });
    }

    return refreshPromise;
}

function handleSessionExpired() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.dispatchEvent(new CustomEvent("auth:session-expired"));

    if (window.location.pathname !== "/login") {
        window.location.assign("/login");
    }
}

export async function apiRequest(endpoint, options = {}) {
    const { _retried = false, ...fetchOptions } = options;
    const token = localStorage.getItem("token");
    const isFormData = fetchOptions.body instanceof FormData;

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...fetchOptions,
        credentials: "include",
        headers: {
            ...(isFormData ? {} : { "Content-Type": "application/json" }),
            ...fetchOptions.headers,
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
    });

    const cleanEndpoint = endpoint.split("?")[0];
    if (
        response.status === 401 &&
        !AUTH_NO_REFRESH_ENDPOINTS.has(cleanEndpoint)
    ) {
        if (!_retried) {
            try {
                await refreshAccessToken();
                return apiRequest(endpoint, { ...fetchOptions, _retried: true });
            } catch {
                handleSessionExpired();
                throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
            }
        }

        handleSessionExpired();
        throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
    }

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Request failed");
    }

    return data;
}
