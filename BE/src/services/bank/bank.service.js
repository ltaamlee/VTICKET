const localCatalog = require("../../shared/banks.vn.json");
const { BadRequestException, NotFoundException } = require("../../exceptions");

const VIETQR_BANKS_URL = "https://api.vietqr.io/v2/banks";
const REFRESH_TTL_MS = 24 * 60 * 60 * 1000; // 24 giờ
const FETCH_TIMEOUT_MS = 10_000;

function normalizeBank(raw) {
    return {
        bin: String(raw?.bin || "").trim(),
        code: String(raw?.code || "").trim(),
        shortName: String(raw?.shortName || raw?.short_name || raw?.code || "").trim(),
        name: String(raw?.name || raw?.shortName || raw?.code || "").trim(),
        logo: String(raw?.logo || "").trim(),
    };
}

function normalizeCatalog(list) {
    if (!Array.isArray(list)) return [];

    return list
        .map(normalizeBank)
        .filter((bank) => bank.bin && bank.code && bank.shortName)
        .sort((a, b) => a.shortName.localeCompare(b.shortName, "vi"));
}

function buildIndexes(banks) {
    const byBin = new Map();
    const byCode = new Map();
    for (const bank of banks) {
        byBin.set(bank.bin, bank);
        byCode.set(bank.code.toUpperCase(), bank);
    }
    return { byBin, byCode };
}


const localBanks = normalizeCatalog(localCatalog?.banks);
const localIndexes = buildIndexes(localBanks);

let catalog = localBanks;
let indexes = localIndexes;
let syncedAt = localCatalog?.syncedAt || null;
let lastRefreshAt = 0;
let refreshInFlight = null;

async function refreshFromVietQr({ force = false } = {}) {
    const now = Date.now();
    if (!force && now - lastRefreshAt < REFRESH_TTL_MS) return catalog;
    if (refreshInFlight) return refreshInFlight;

    refreshInFlight = (async () => {
        try {
            const response = await fetch(VIETQR_BANKS_URL, {
                headers: { accept: "application/json" },
                signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const payload = await response.json();
            if (payload?.code !== "00") throw new Error(`VietQR code ${payload?.code}`);

            const next = normalizeCatalog(payload.data);
            // Danh mục rỗng hoặc teo bất thường -> coi như lỗi, giữ bản cũ.
            if (next.length < localBanks.length / 2) {
                throw new Error(`Danh mục trả về quá ít (${next.length})`);
            }

            catalog = next;
            indexes = buildIndexes(next);
            syncedAt = new Date().toISOString();
            lastRefreshAt = Date.now();
            console.log(`[Bank] Đã làm mới danh mục ngân hàng từ VietQR (${next.length} ngân hàng)`);
        } catch (error) {
            // Giữ danh mục cục bộ. Chỉ log để không làm ồn log mỗi request.
            console.warn("[Bank] Không làm mới được danh mục từ VietQR:", error.message || error.name);
        } finally {
            lastRefreshAt = Date.now();
            refreshInFlight = null;
        }

        return catalog;
    })();

    return refreshInFlight;
}

/** Gọi lúc khởi động server (không chặn luồng listen). */
function warmUp() {
    return refreshFromVietQr();
}

// ==================== API ĐỌC ====================

/** Toàn bộ danh mục (mặc định trả bản trong RAM, không gọi mạng). */
function listBanks({ refresh = false } = {}) {
    if (refresh) refreshFromVietQr().catch(() => {});
    return catalog;
}

function findByBin(bin) {
    return indexes.byBin.get(String(bin || "").trim()) || null;
}

function findByCode(code) {
    return indexes.byCode.get(String(code || "").trim().toUpperCase()) || null;
}

function requireBank({ bin, code } = {}) {
    const bank = findByBin(bin) || findByCode(code);
    if (!bank) {
        throw new BadRequestException("Ngân hàng không hợp lệ hoặc chưa được hỗ trợ");
    }
    return bank;
}

function requireBankByBin(bin) {
    const bank = findByBin(bin);
    if (!bank) {
        throw new NotFoundException("Không tìm thấy ngân hàng theo BIN");
    }
    return bank;
}

/** Thông tin phiên bản danh mục đang dùng (phục vụ admin/đối soát). */
function getCatalogMeta() {
    return {
        source: VIETQR_BANKS_URL,
        count: catalog.length,
        syncedAt,
        servedFrom: catalog === localBanks ? "LOCAL" : "VIETQR",
        localCount: localBanks.length,
    };
}

module.exports = {
    VIETQR_BANKS_URL,
    normalizeBank,
    normalizeCatalog,
    warmUp,
    refreshFromVietQr,
    listBanks,
    findByBin,
    findByCode,
    requireBank,
    requireBankByBin,
    getCatalogMeta,
};
