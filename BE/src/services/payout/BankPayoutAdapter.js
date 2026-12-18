/**
 * BankPayoutAdapter - Chi trả thật qua ngân hàng / payout provider.
 *
 * TRẠNG THÁI: CHƯA ĐƯỢC CẤU HÌNH.
 *
 * Chưa có tài liệu API chi trả (payout/disbursement) nào được cung cấp cho dự án,
 * và SePay Gateway hiện dùng để THU tiền (nạp ví, thanh toán vé) - webhook của
 * nó KHÔNG cung cấp chức năng chuyển tiền ra. Vì vậy adapter này:
 *  - Không bịa endpoint, không bịa credentials.
 *  - Luôn báo "chưa cấu hình" và từ chối chi trả (không bao giờ giả vờ thành công).
 *
 * Để bật trên Production, cần cung cấp đủ:
 *  1. Tài liệu API chi trả của provider (endpoint, payload, chữ ký xác thực).
 *  2. Credentials (client id/secret, merchant id, khoá ký...) - đặt trong .env,
 *     KHÔNG bao giờ gửi xuống frontend.
 *  3. Quy trình xác nhận: mã giao dịch provider trả về + API tra cứu trạng thái
 *     (bắt buộc để đối soát khi timeout).
 *
 * Khi có đủ, cài đặt `payout()` và `queryStatus()` tại đây theo tài liệu,
 * đặt PAYOUT_PROVIDER=bank và kiểm thử ở Staging trước.
 */

const PayoutAdapter = require("./PayoutAdapter");
const PayoutError = require("./PayoutError");

class BankPayoutAdapter extends PayoutAdapter {
    get name() {
        return "bank";
    }

    isConfigured() {
        const endpoint = process.env.PAYOUT_API_URL;
        const apiKey = process.env.PAYOUT_API_KEY;
        return Boolean(endpoint && apiKey);
    }

    async payout() {
        if (!this.isConfigured()) {
            throw new PayoutError(
                "Chưa cấu hình cổng chi trả ngân hàng (PAYOUT_API_URL / PAYOUT_API_KEY).",
                { outcome: "failed" }
            );
        }

        // Không có tài liệu API chi trả -> không tự đoán cách gọi.
        throw new PayoutError(
            "BankPayoutAdapter chưa được cài đặt: cần tài liệu API chi trả của ngân hàng/provider.",
            { outcome: "failed" }
        );
    }

    async queryStatus() {
        throw new PayoutError(
            "BankPayoutAdapter chưa được cài đặt: cần API tra cứu trạng thái giao dịch chi trả.",
            { outcome: "unknown" }
        );
    }
}

module.exports = BankPayoutAdapter;
