export function getDefaultRoleDashboard(role) {
    if (role === "ADMIN") return "/admin/dashboard";
    if (role === "ORGANIZER") return "/organizer/dashboard";
    return "/";
}

export function getPostLoginRedirect(user, from) {
    const role = user?.role;
    const isSafeFrom =
        typeof from === "string" &&
        from.startsWith("/") &&
        !from.startsWith("//") &&
        !from.startsWith("/403") &&
        !from.startsWith("/admin") &&
        (!from.startsWith("/organizer") ||
            from === "/organizer/register" ||
            role === "ORGANIZER") &&
        (role === "USER" ||
            (role === "ORGANIZER" &&
                (from.startsWith("/organizer/register") ||
                    from.startsWith("/resales") ||
                    from.startsWith("/events") ||
                    from === "/")));

    if (isSafeFrom) {
        return from;
    }

    return getDefaultRoleDashboard(role);
}
