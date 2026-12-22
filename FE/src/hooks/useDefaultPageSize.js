import { useSystemSettings } from "../contexts/SystemSettingsContext";

const MIN_PAGE_SIZE = 1;
const MAX_PAGE_SIZE = 100;

function normalize(value, fallback = 10) {
    const parsed = Number(value);

    if (value === null || value === "" || !Number.isInteger(parsed)) return fallback;

    return Math.min(MAX_PAGE_SIZE, Math.max(MIN_PAGE_SIZE, parsed));
}

// Admin System
export function useDefaultPageSize(fallback = 10) {
    const { settings } = useSystemSettings();

    return normalize(settings?.defaultPageSize, normalize(fallback));
}

export { normalize as normalizePageSize, MIN_PAGE_SIZE, MAX_PAGE_SIZE };
