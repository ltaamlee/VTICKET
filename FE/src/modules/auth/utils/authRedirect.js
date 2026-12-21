/**
 * Xác định đường dẫn điều hướng sau khi đăng nhập thành công,
 * đảm bảo nhất quán giữa đăng nhập thường và đăng nhập Google.
 */
export function getPostLoginRedirect(user, from) {
    const isSafeFrom =
        typeof from === "string" &&
        from.startsWith("/") &&
        !from.startsWith("//") &&
        (!from.startsWith("/admin") || user?.role === "ADMIN") &&
        (!from.startsWith("/organizer") ||
            from === "/organizer/register" ||
            user?.role === "ORGANIZER");

    if (isSafeFrom) {
        return from;
    }

    if (user?.role === "ADMIN") {
        return "/admin/dashboard";
    }

    if (user?.role === "ORGANIZER") {
        return "/organizer/dashboard";
    }

    return "/";
}

