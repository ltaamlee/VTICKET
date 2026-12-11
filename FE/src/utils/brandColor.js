export const BRAND_TONES = [
    "50",
    "100",
    "200",
    "300",
    "400",
    "500",
    "600",
    "700",
    "800",
    "900",
    "950",
];

export const DEFAULT_BRAND_COLOR = "#2563EB";


const REFERENCE_SCALE = {
    50: { l: 0.97, c: 0.014 },
    100: { l: 0.932, c: 0.032 },
    200: { l: 0.882, c: 0.059 },
    300: { l: 0.809, c: 0.105 },
    400: { l: 0.707, c: 0.165 },
    500: { l: 0.623, c: 0.214 },
    600: { l: 0.546, c: 0.245 },
    700: { l: 0.488, c: 0.243 },
    800: { l: 0.424, c: 0.199 },
    900: { l: 0.379, c: 0.146 },
    950: { l: 0.282, c: 0.091 },
};

/** Bang mau mac dinh khi chua co cau hinh tu he thong. */
export const DEFAULT_BRAND_PALETTE = {
    50: "#eff6ff",
    100: "#dbeafe",
    200: "#bfdbfe",
    300: "#93c5fd",
    400: "#60a5fa",
    500: "#3b82f6",
    600: "#2563eb",
    700: "#1d4ed8",
    800: "#1e40af",
    900: "#1e3a8a",
    950: "#172554",
};

/** Cac mau de xuat nhanh trong trang System Setting. */
export const BRAND_PRESETS = [
    { name: "Xanh dương", color: "#2563EB" },
    { name: "Chàm", color: "#4F46E5" },
    { name: "Tím", color: "#7C3AED" },
    { name: "Hồng", color: "#DB2777" },
    { name: "Đỏ", color: "#DC2626" },
    { name: "Cam", color: "#EA580C" },
    { name: "Hổ phách", color: "#D97706" },
    { name: "Vàng", color: "#CA8A04" },
    { name: "Xanh lá", color: "#16A34A" },
    { name: "Ngọc lam", color: "#0891B2" },
    { name: "Xanh navy", color: "#1E40AF" },
    { name: "Xám than", color: "#475569" },
];

/**
 * Chuyen HEX -> RGB (0-255 moi kenh).
 * Tra ve null neu chuoi khong phai HEX hop le.
 */
export function hexToRgb(hex) {
    const normalized = String(hex || "").trim().replace(/^#/, "");

    if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return null;

    return {
        r: parseInt(normalized.slice(0, 2), 16),
        g: parseInt(normalized.slice(2, 4), 16),
        b: parseInt(normalized.slice(4, 6), 16),
    };
}

/**
 * Chuyen RGB (0-255 moi kenh) -> HEX.
 */
export function rgbToHex(r, g, b) {
    const toHex = (value) =>
        Math.round(Math.min(255, Math.max(0, value)))
            .toString(16)
            .padStart(2, "0");

    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/* ============================================================
 * OKLab / OKLCH
 * ========================================================== */

const srgbToLinear = (value) => {
    const channel = value / 255;

    return channel <= 0.04045
        ? channel / 12.92
        : Math.pow((channel + 0.055) / 1.055, 2.4);
};

const linearToSrgb = (value) => {
    const channel =
        value <= 0.0031308 ? value * 12.92 : 1.055 * Math.pow(value, 1 / 2.4) - 0.055;

    return Math.round(Math.min(1, Math.max(0, channel)) * 255);
};

/** RGB (0-255) -> OKLCH. */
export function rgbToOklch(r, g, b) {
    const lr = srgbToLinear(r);
    const lg = srgbToLinear(g);
    const lb = srgbToLinear(b);

    const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
    const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
    const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;

    const l_ = Math.cbrt(l);
    const m_ = Math.cbrt(m);
    const s_ = Math.cbrt(s);

    const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
    const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
    const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

    const C = Math.sqrt(A * A + B * B);
    let H = (Math.atan2(B, A) * 180) / Math.PI;

    if (H < 0) H += 360;

    return { l: L, c: C, h: H };
}

/** OKLCH -> RGB (0-255). */
export function oklchToRgb({ l, c, h }) {
    const hRad = (h * Math.PI) / 180;
    const A = Math.cos(hRad) * c;
    const B = Math.sin(hRad) * c;

    const l_ = l + 0.3963377774 * A + 0.2158037573 * B;
    const m_ = l - 0.1055613458 * A - 0.0638541728 * B;
    const s_ = l - 0.0894841775 * A - 1.291485548 * B;

    const l3 = l_ * l_ * l_;
    const m3 = m_ * m_ * m_;
    const s3 = s_ * s_ * s_;

    return {
        r: linearToSrgb(
            4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3
        ),
        g: linearToSrgb(
            -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3
        ),
        b: linearToSrgb(
            -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3
        ),
    };
}

/** Kiem tra mau co nam trong gamut sRGB hay khong. */
function isInGamut({ l, c, h }) {
    const { r, g, b } = oklchToRgb({ l, c, h });

    return (
        r >= 0 &&
        r <= 255 &&
        g >= 0 &&
        g <= 255 &&
        b >= 0 &&
        b <= 255
    );
}

/**
 * Giam chroma cho den khi mau nam trong gamut sRGB.
 * Neu chroma da o muc thap nhat ma van ngoai gamut thi giam lightness.
 */
function clampToGamut(l, c, h) {
    if (isInGamut({ l, c, h })) return c;

    let low = 0;
    let high = c;

    for (let i = 0; i < 24; i += 1) {
        const mid = (low + high) / 2;

        if (isInGamut({ l, c: mid, h })) {
            low = mid;
        } else {
            high = mid;
        }
    }

    if (low > 0.0001) return low;

    // Mau qua "sau" -> ha lightness cho den khi vao gamut.
    for (let step = 0; step <= 1.0001; step += 0.01) {
        const candidateL = l - step;

        if (candidateL < 0) break;

        if (isInGamut({ l: candidateL, c, h })) return c;
    }

    return 0;
}

/** Do sang / chroma cua mau chu dao theo he so cua tone tham chieu. */
function toneRatio(tone, anchorTone) {
    const reference = REFERENCE_SCALE[tone];
    const anchor = REFERENCE_SCALE[anchorTone];

    if (!reference || !anchor || anchor.c === 0) return 1;

    return reference.c / anchor.c;
}

/**
 * Sinh bang mau day du (50 -> 950) tu mot mau chu dao.
 *
 * @param {string} hex          Mau chu dao (HEX 6 ky tu).
 * @param {object} [options]
 * @param {string} [options.anchorTone="600"]
 *        Tone nao se giu nguyen mau chu dao. Ví du "500" -> mau chon
 *        se la mau dung o cap 500, cac cap khac tuyet doi theo.
 * @returns {object} Bang mau { "50": "#hex", ... } kem metadata.
 */
export function buildBrandPalette(hex, options = {}) {
    const { anchorTone = "600" } = options;

    const rgb = hexToRgb(hex);

    if (!rgb) {
        return {
            palette: { ...DEFAULT_BRAND_PALETTE },
            anchorTone,
            base: DEFAULT_BRAND_COLOR,
        };
    }

    const base = rgbToOklch(rgb.r, rgb.g, rgb.b);

    const anchor = REFERENCE_SCALE[anchorTone] || REFERENCE_SCALE["600"];
    const anchorL = base.l;
    const anchorC = clampToGamut(anchorL, base.c, base.h);

    const palette = {};

    for (const tone of BRAND_TONES) {
        // Do sang cua tone = do sang tham chieu + do lech cua mau chu dao.
        const reference = REFERENCE_SCALE[tone];
        const targetL = Math.min(
            0.995,
            Math.max(0.05, reference.l + (anchorL - REFERENCE_SCALE["600"].l))
        );

        // Mau chu dao giu nguyen o cap anchor.
        if (tone === anchorTone) {
            palette[tone] = rgbToHex(rgb.r, rgb.g, rgb.b);
            continue;
        }

        const targetC = clampToGamut(
            targetL,
            anchorC * toneRatio(tone, anchorTone),
            base.h
        );

        const toneRgb = oklchToRgb({ l: targetL, c: targetC, h: base.h });

        palette[tone] = rgbToHex(toneRgb.r, toneRgb.g, toneRgb.b);
    }

    return {
        palette,
        anchorTone,
        base: rgbToHex(rgb.r, rgb.g, rgb.b),
        hue: Math.round(base.h),
        lightness: Number(base.l.toFixed(3)),
        chroma: Number(base.c.toFixed(3)),
    };
}

/**
 * Do tuong phan giua mau nen va mau chu dao (WCAG).
 * Dung de chon mau chu cho nut "text-white" hay "text-(--brand-950)".
 */export function getContrastRatio(hexA, hexB) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);

    if (!a || !b) return 0;

    const luminance = ({ r, g, b: blue }) =>
        0.2126 * srgbToLinear(r) +
        0.7152 * srgbToLinear(g) +
        0.0722 * srgbToLinear(blue);

    const lumA = luminance(a);
    const lumB = luminance(b);

    const lighter = Math.max(lumA, lumB);
    const darker = Math.min(lumA, lumB);

    return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Chon mau chu doc/hop nhat cho nen bat ky.
 * Tra ve "#FFFFFF" hoac "#0B1220" (den phong toi) tuy do tuong phan.
 */
export function getReadableTextColor(background) {
    const onWhite = getContrastRatio(background, "#FFFFFF");
    const onDark = getContrastRatio(background, "#0B1220");

    return onWhite >= onDark ? "#FFFFFF" : "#0B1220";
}

/**
 * Cac ho mau "phan tach" trong codebase (indigo, violet, sky...) duoc
 * ghep vao cung mot hue voi mau thuong hieu de giao dien co dong bo.
 *
 * Voi moi ho, cac cap duoc giu nguyen do lech sang toi cua chinh no,
 * nhung hue se lay tu mau thuong hieu. Cach nay giu duoc "khong bi sac"
 * giua cac trang ma van doi toan bo mau theo setting.
 */
const DERIVED_FAMILY_OFFSETS = {
    indigo: 0,
    violet: -6,
    purple: -10,
    sky: 6,
    cyan: 10,
    teal: 4,
};

/**
 * Tao bang mau cho mot ho mau phat sinh tu mau thuong hieu.
 *
 * @param {string} hex        Mau chu dao.
 * @param {string} family     Ten ho: "indigo" | "violet" | "sky" | ...
 * @param {string} anchorTone Cap giu nguyen mau goc.
 */
export function buildDerivedFamily(hex, family, anchorTone = "600") {
    const offset = DERIVED_FAMILY_OFFSETS[family] ?? 0;

    if (!offset) {
        return buildBrandPalette(hex, { anchorTone }).palette;
    }

    const rgb = hexToRgb(hex);

    if (!rgb) return { ...DEFAULT_BRAND_PALETTE };

    const base = rgbToOklch(rgb.r, rgb.g, rgb.b);
    const shifted = { l: base.l, c: base.c, h: (base.h + offset + 360) % 360 };

    const anchor = REFERENCE_SCALE[anchorTone] || REFERENCE_SCALE["600"];
    const anchorC = clampToGamut(shifted.l, shifted.c, shifted.h);

    const palette = {};

    for (const tone of BRAND_TONES) {
        const reference = REFERENCE_SCALE[tone];
        const targetL = Math.min(
            0.995,
            Math.max(0.05, reference.l + (shifted.l - REFERENCE_SCALE["600"].l))
        );

        if (tone === anchorTone) {
            const toneRgb = oklchToRgb({
                l: shifted.l,
                c: anchorC,
                h: shifted.h,
            });

            palette[tone] = rgbToHex(toneRgb.r, toneRgb.g, toneRgb.b);
            continue;
        }

        const targetC = clampToGamut(
            targetL,
            anchorC * toneRatio(tone, anchorTone),
            shifted.h
        );

        const toneRgb = oklchToRgb({ l: targetL, c: targetC, h: shifted.h });

        palette[tone] = rgbToHex(toneRgb.r, toneRgb.g, toneRgb.b);
    }

    return palette;
}
