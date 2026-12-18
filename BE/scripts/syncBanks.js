const fs = require("node:fs/promises");
const path = require("node:path");

const VIETQR_BANKS_URL = "https://api.vietqr.io/v2/banks";
const OUTPUT_FILE = path.resolve(__dirname, "../src/shared/banks.vn.json");

/** Chỉ giữ các trường cần dùng, bỏ các trường nội bộ của VietQR. */
function normalizeBank(raw) {
    return {
        bin: String(raw.bin || "").trim(),
        code: String(raw.code || "").trim(),
        shortName: String(raw.shortName || raw.short_name || raw.code || "").trim(),
        name: String(raw.name || raw.shortName || raw.code || "").trim(),
        logo: String(raw.logo || "").trim(),
    };
}

async function main() {
    const response = await fetch(VIETQR_BANKS_URL, {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(20_000),
    });

    if (!response.ok) {
        throw new Error(`VietQR trả về HTTP ${response.status}`);
    }

    const payload = await response.json();
    if (payload?.code !== "00" || !Array.isArray(payload?.data)) {
        throw new Error(`Phản hồi VietQR không hợp lệ: ${payload?.code || "unknown"}`);
    }

    const banks = payload.data
        .map(normalizeBank)
        .filter((bank) => bank.bin && bank.code && bank.shortName)
        // Sắp xếp theo tên viết tắt để dropdown ổn định giữa các lần chạy.
        .sort((a, b) => a.shortName.localeCompare(b.shortName, "vi"));

    const output = {
        source: VIETQR_BANKS_URL,
        syncedAt: new Date().toISOString(),
        count: banks.length,
        banks,
    };

    await fs.writeFile(OUTPUT_FILE, `${JSON.stringify(output, null, 2)}\n`, "utf8");

    console.log(`Đã ghi ${banks.length} ngân hàng vào ${OUTPUT_FILE}`);
}

main().catch((error) => {
    console.error("Đồng bộ danh mục ngân hàng thất bại:", error.message);
    process.exitCode = 1;
});
