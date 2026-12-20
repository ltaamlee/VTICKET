import {
    buildBrandPalette,
    buildDerivedFamily,
    BRAND_TONES,
    DEFAULT_BRAND_COLOR,
} from "./brandColor";

/**
 * Cac ho mau "nhung" trong codebase (blue, indigo, violet, purple, sky)
 * duoc ghep ve cung mot hue voi mau chu dao de giao dien co dong bo.
 *
 * Chi nhung ho nay duoc gan lai. Cac ho trang thai (red, emerald, amber,
 * rose, orange...) giu nguyen de nguoi dung van doc duoc ngay nghia.
 */
export const BRAND_FAMILIES = {
    blue: 0,
    indigo: 0,
    violet: -6,
    purple: -10,
    sky: 6,
};

/**
 * Navy la ho rieng cua VTicket (dung cho logo, ten thuong hieu, the
 * thong ke). No duoc sinh tu mau chu dao nhung giu cap 700 la mau goc
 * de chu tren nen sang van doc duoc.
 */
const NAVY_ANCHOR_TONE = "700";

/**
 * Sinh toan bo bien CSS can override cho mot mau chu dao.
 *
 * @param {string} hex Mau chu dao (HEX 6 ky tu).
 * @returns {object} Map { "--color-blue-600": "#hex", ... }
 */
export function buildBrandTheme(hex) {
    const theme = {};

    for (const family of Object.keys(BRAND_FAMILIES)) {
        const palette = buildDerivedFamily(hex, family, "600");

        for (const tone of BRAND_TONES) {
            theme[`--color-${family}-${tone}`] = palette[tone];
        }
    }

    const navy = buildBrandPalette(hex, { anchorTone: NAVY_ANCHOR_TONE });

    for (const tone of BRAND_TONES) {
        theme[`--color-navy-${tone}`] = navy.palette[tone];
    }

    return theme;
}

/**
 * Ghi cac bien CSS cua Tailwind vao `documentElement` de toan bo class
 * `bg-blue-600`, `text-indigo-500`, `bg-navy-600`... doi mau theo setting.
 *
 * Tailwind v4 bien moi mau thanh `var(--color-*)`, nen chi can gan lai
 * bien la moi cac utility dang ton tai doi mau ngay - khong can sua
 * tung file JSX.
 *
 * @param {string} hex        Mau chu dao.
 * @param {Element} [target]  Element nhan bien (mac dinh documentElement).
 * @returns {object} Bang bien da ghi.
 */
export function applyBrandTheme(hex, target = document.documentElement) {
    const safeHex = /^#[0-9A-Fa-f]{6}$/.test(String(hex || "").trim())
        ? String(hex).trim()
        : DEFAULT_BRAND_COLOR;

    const theme = buildBrandTheme(safeHex);

    for (const [variable, value] of Object.entries(theme)) {
        target.style.setProperty(variable, value);
    }

    // Bien nay dung cho cac noi can mau chu dao "raw" (khong phai theo cap).
    target.style.setProperty("--primary-color", safeHex);

    return theme;
}

/**
 * Xoa cac bien da gan (dung khi can khoi phuc mac dinh).
 */
export function clearBrandTheme(target = document.documentElement) {
    for (const family of Object.keys(BRAND_FAMILIES)) {
        for (const tone of BRAND_TONES) {
            target.style.removeProperty(`--color-${family}-${tone}`);
        }
    }

    for (const tone of BRAND_TONES) {
        target.style.removeProperty(`--color-navy-${tone}`);
    }

    target.style.removeProperty("--primary-color");
}
