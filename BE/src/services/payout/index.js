/**
 * Payout Provider - chọn adapter theo môi trường.
 *
 * Cùng một WithdrawalService cho mọi môi trường; chỉ adapter được thay:
 *  - Sandbox / Staging: PAYOUT_PROVIDER=mock  -> MockPayoutAdapter (không chuyển tiền thật)
 *  - Production:        PAYOUT_PROVIDER=bank  -> BankPayoutAdapter (chỉ khi đã cấu hình)
 *
 * Mặc định an toàn: nếu không đặt biến môi trường -> "mock".
 */

const MockPayoutAdapter = require("./MockPayoutAdapter");
const BankPayoutAdapter = require("./BankPayoutAdapter");

const ADAPTERS = {
    mock: () => new MockPayoutAdapter(),
    bank: () => new BankPayoutAdapter(),
};

function getProviderName() {
    const name = String(process.env.PAYOUT_PROVIDER || "mock").trim().toLowerCase();
    return ADAPTERS[name] ? name : "mock";
}

function getPayoutAdapter() {
    return ADAPTERS[getProviderName()]();
}

module.exports = {
    getProviderName,
    getPayoutAdapter,
};
