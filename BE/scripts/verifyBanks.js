/**
 * Kiểm tra nhanh danh mục ngân hàng + tra cứu BIN/mã (không cần DB, không cần server).
 *
 * Chạy: node scripts/verifyBanks.js
 */

const assert = require("node:assert/strict");
const bankService = require("../src/services/bank/bank.service");

const banks = bankService.listBanks();
assert.ok(banks.length >= 50, `Danh mục quá ít: ${banks.length}`);
console.log(`✓ Danh mục có ${banks.length} ngân hàng`);

for (const bank of banks) {
    assert.match(bank.bin, /^\d{6}$/, `BIN sai định dạng: ${bank.bin}`);
    assert.ok(bank.code, `Thiếu code cho BIN ${bank.bin}`);
    assert.ok(bank.shortName, `Thiếu shortName cho BIN ${bank.bin}`);
    assert.ok(bank.name, `Thiếu name cho BIN ${bank.bin}`);
}
console.log("✓ Mọi bản ghi có đủ bin/code/shortName/name");

const vcb = bankService.findByCode("vcb");
assert.ok(vcb, "Không tra được Vietcombank theo code");
assert.equal(vcb.bin, "970436");
console.log(`✓ findByCode('vcb') -> ${vcb.shortName} (${vcb.bin})`);

const byBin = bankService.findByBin("970436");
assert.equal(byBin?.code, "VCB");
console.log(`✓ findByBin('970436') -> ${byBin.code}`);

assert.equal(bankService.findByBin("000000"), null);
assert.equal(bankService.findByCode("KHONGCO"), null);
console.log("✓ BIN/mã không tồn tại trả về null");

const required = bankService.requireBank({ code: "ICB" });
assert.equal(required.bin, "970415");
console.log(`✓ requireBank({code:'ICB'}) -> ${required.shortName}`);

assert.throws(
    () => bankService.requireBank({ bin: "123" }),
    /không hợp lệ|chưa được hỗ trợ/i
);
console.log("✓ requireBank với BIN sai ném BadRequest");

assert.throws(() => bankService.requireBankByBin("123"), /Không tìm thấy/i);
console.log("✓ requireBankByBin với BIN sai ném NotFound");

const meta = bankService.getCatalogMeta();
assert.equal(meta.count, banks.length);
console.log(`✓ meta: nguồn=${meta.servedFrom}, ${meta.count} ngân hàng, local=${meta.localCount}`);

console.log("\nTất cả kiểm tra danh mục ngân hàng đều đạt.");
