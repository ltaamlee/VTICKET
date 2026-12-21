/**
 * Kiểm tra các hàm chuẩn hoá dữ liệu tài khoản ngân hàng (không cần DB).
 *
 * Chạy: node scripts/verifyBankAccounts.js
 */

const assert = require("node:assert/strict");
const {
    normalizeAccountNumber,
    normalizeAccountName,
} = require("../src/services/wallet/bankAccount.service");

// Số tài khoản: bỏ khoảng trắng, dấu chấm, gạch nối.
assert.equal(normalizeAccountNumber(" 0123 456 789 "), "0123456789");
assert.equal(normalizeAccountNumber("0123.456.789"), "0123456789");
assert.equal(normalizeAccountNumber("0123-456-789"), "0123456789");
assert.equal(normalizeAccountNumber(null), "");
console.log("✓ normalizeAccountNumber");

// Tên chủ tài khoản: gộp khoảng trắng, viết hoa, giữ tiếng Việt có dấu.
assert.equal(normalizeAccountName("  nguyen   van a "), "NGUYEN VAN A");
assert.equal(normalizeAccountName("Nguyễn Văn Á"), "NGUYỄN VĂN Á");
assert.equal(normalizeAccountName(undefined), "");
console.log("✓ normalizeAccountName");

// Mẫu hợp lệ (kiểm tra bằng regex nội bộ giống service).
const ACCOUNT_NUMBER_PATTERN = /^\d{6,20}$/;
for (const value of ["0123456789", "123456", "9".repeat(20)]) {
    assert.ok(ACCOUNT_NUMBER_PATTERN.test(value), `Phải hợp lệ: ${value}`);
}
for (const value of ["12345", "abc123456", "1".repeat(21), ""]) {
    assert.ok(!ACCOUNT_NUMBER_PATTERN.test(value), `Phải bị từ chối: ${value}`);
}
console.log("✓ Kiểm tra mẫu số tài khoản");

const ACCOUNT_NAME_PATTERN = /^[A-Za-zÀ-ỹ\s.'-]{2,100}$/;
for (const value of ["NGUYEN VAN A", "NGUYỄN VĂN Á", "LE THI B-ANH"]) {
    assert.ok(ACCOUNT_NAME_PATTERN.test(value), `Phải hợp lệ: ${value}`);
}
for (const value of ["A", "NGUYEN 123", "NGUYEN@VAN", ""]) {
    assert.ok(!ACCOUNT_NAME_PATTERN.test(value), `Phải bị từ chối: ${value}`);
}
console.log("✓ Kiểm tra mẫu tên chủ tài khoản");

console.log("\nTất cả kiểm tra tài khoản ngân hàng đều đạt.");
