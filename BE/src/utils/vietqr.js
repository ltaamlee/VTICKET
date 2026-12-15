const VIETQR_IMAGE_BASE = "https://img.vietqr.io/image";

function toPositiveInt(value) {
    const number = Math.round(Number(value));
    return Number.isSafeInteger(number) && number > 0 ? number : null;
}

function buildWithdrawTransferContent(requestCode) {
    const code = String(requestCode || "").trim().toUpperCase().replace(/\s+/g, "");
    return code ? `RUT_${code}` : null;
}

/**
 * @param {Object} params
 * @param {string|number} params.bankBin       BIN ngân hàng (6 chữ số)
 * @param {string} params.accountNumber        Số tài khoản nhận
 * @param {number} [params.amount]             Số tiền (VND, nguyên dương)
 * @param {string} [params.addInfo]            Nội dung chuyển khoản
 * @param {string} [params.accountName]        Tên chủ tài khoản
 * @param {string} [params.template="compact2"] Mẫu ảnh VietQR
 * @returns {string|null} URL ảnh VietQR (null nếu thiếu BIN/số tài khoản hợp lệ)
 */
function buildVietQrUrl({
    bankBin,
    accountNumber,
    amount,
    addInfo,
    accountName,
    template = "compact2",
}) {
    const bin = String(bankBin ?? "").replace(/\D/g, "");
    const account = String(accountNumber ?? "").replace(/[\s.-]/g, "");

    if (!/^\d{6}$/.test(bin)) return null;
    if (!/^\d{6,20}$/.test(account)) return null;

    const params = new URLSearchParams();

    const amountValue = toPositiveInt(amount);
    if (amountValue !== null) params.set("amount", String(amountValue));

    const info = String(addInfo ?? "").trim();
    if (info) params.set("addInfo", info);

    const name = String(accountName ?? "").trim();
    if (name) params.set("accountName", name);

    const query = params.toString();
    const templatePart = template ? `-${encodeURIComponent(template)}` : "";

    return `${VIETQR_IMAGE_BASE}/${bin}-${account}${templatePart}.png${
        query ? `?${query}` : ""
    }`;
}

module.exports = {
    VIETQR_IMAGE_BASE,
    buildWithdrawTransferContent,
    buildVietQrUrl,
};
