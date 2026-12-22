export function buildQuery(params = {}, { skipFalse = false } = {}) {
    const searchParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") return;
        if (skipFalse && value === false) return;
        searchParams.append(key, String(value));
    });

    const query = searchParams.toString();
    return query ? `?${query}` : "";
}

export function queryString(params = {}, options = {}) {
    return buildQuery(params, options).replace(/^\?/, "");
}
