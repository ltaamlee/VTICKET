import { useSystemSettings } from "../contexts/SystemSettingsContext";

const MIN_PAGE_SIZE = 1;
const MAX_PAGE_SIZE = 100;

/**
 * Chuan hoa so dong moi trang.
 */
function normalize(value, fallback = 10) {
    const parsed = Number(value);

    if (value === null || value === "" || !Number.isInteger(parsed)) return fallback;

    return Math.min(MAX_PAGE_SIZE, Math.max(MIN_PAGE_SIZE, parsed));
}

/**
 * Lay "so dong moi trang" tu cau hinh he thong (Admin -> System Setting).
 *
 * Trang nao can dung so dong nay thi truyen `pageSize` (gia tri tu API
 * tra ve) vao ham nay, hoac dung truc tiep `defaultPageSize` khi phai
 * gui tham so len BE.
 *
 * @param {number} [fallback] Gia tri dung khi cau hinh chua san.
 * @returns {number}
 */
export function useDefaultPageSize(fallback = 10) {
    const { settings } = useSystemSettings();

    return normalize(settings?.defaultPageSize, normalize(fallback));
}

export { normalize as normalizePageSize, MIN_PAGE_SIZE, MAX_PAGE_SIZE };
