import { apiRequest } from "../../../services/api";

const CACHE_KEY = "vticket.banks.vn";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

let memoryCache = null;
let memoryCacheAt = 0;
let inFlight = null;

function readLocalCache() {
    try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed?.banks) || !parsed.banks.length) return null;
        if (Date.now() - Number(parsed.savedAt || 0) > CACHE_TTL_MS) return null;
        return parsed;
    } catch {
        return null;
    }
}

function writeLocalCache(banks) {
    try {
        localStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ savedAt: Date.now(), banks })
        );
    } catch {
        // localStorage đầy/bị chặn: bỏ qua, RAM cache vẫn dùng được.
    }
}

/**
 * Lấy danh sách ngân hàng.
 * @param {{ force?: boolean }} [options] force=true: bỏ qua cache, gọi lại API.
 * @returns {Promise<Array<{bin: string, code: string, shortName: string, name: string, logo: string}>>}
 */
export async function getBanks({ force = false } = {}) {
    if (!force && memoryCache && Date.now() - memoryCacheAt < CACHE_TTL_MS) {
        return memoryCache;
    }

    if (!force) {
        const local = readLocalCache();
        if (local) {
            memoryCache = local.banks;
            memoryCacheAt = Number(local.savedAt) || Date.now();
            return memoryCache;
        }
    }

    if (inFlight) return inFlight;

    inFlight = apiRequest("/banks")
        .then((res) => {
            const banks = res.data?.banks || [];
            if (banks.length) {
                memoryCache = banks;
                memoryCacheAt = Date.now();
                writeLocalCache(banks);
            }
            return banks;
        })
        .finally(() => {
            inFlight = null;
        });

    return inFlight;
}

export function getCachedBanks() {
    if (memoryCache) return memoryCache;
    const local = readLocalCache();
    if (local) {
        memoryCache = local.banks;
        memoryCacheAt = Number(local.savedAt) || Date.now();
        return memoryCache;
    }
    return [];
}

export function findCachedBankByBin(bin) {
    return getCachedBanks().find((bank) => bank.bin === String(bin)) || null;
}

export function clearBankCache() {
    memoryCache = null;
    memoryCacheAt = 0;
    try {
        localStorage.removeItem(CACHE_KEY);
    } catch {
        // ignore
    }
}
