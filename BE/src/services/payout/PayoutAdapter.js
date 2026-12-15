/**
 * Giao diện chung cho mọi adapter chi trả (payout).
 *
 * Mỗi adapter nhận một "lệnh chi trả" đã được WithdrawalService chuẩn bị sẵn và
 * trả về một kết quả chuẩn hoá. Adapter KHÔNG được đụng vào ví hay database -
 * chỉ nói chuyện với provider và trả kết quả.
 *
 * @typedef {Object} PayoutInstruction
 * @property {string} withdrawalId   ID yêu cầu rút (dùng làm khoá idempotency)
 * @property {string} requestCode    Mã yêu cầu hiển thị (WD-...)
 * @property {number} amount         Số tiền yêu cầu (VND)
 * @property {number} netAmount      Số tiền thực chuyển cho người nhận (VND)
 * @property {string} currency       "VND"
 * @property {string} [bankBin]      BIN ngân hàng đích
 * @property {string} [bankCode]     Mã ngân hàng đích
 * @property {string} bankName       Tên ngân hàng đích
 * @property {string} accountNumber Số tài khoản nhận
 * @property {string} accountHolder Tên chủ tài khoản
 * @property {string} idempotencyKey Khoá chống chi trả trùng
 * @property {string} transferContent Nội dung chuyển khoản
 *
 * @typedef {Object} PayoutResult
 * @property {"succeeded"|"failed"|"pending"|"unknown"} status
 * @property {string|null} providerReference Mã tra cứu phía provider
 * @property {string|null} [failureReason]   Lý do khi status = "failed"
 * @property {Object|null} [raw]             Phản hồi thô (chỉ lưu khi cần đối soát)
 *
 * Quy ước:
 *  - "succeeded": provider XÁC NHẬN đã chuyển tiền.
 *  - "failed":    provider XÁC NHẬN chưa chuyển tiền.
 *  - "pending":   đã gửi, provider đang xử lý (chưa có kết quả cuối).
 *  - "unknown":   timeout/lỗi mạng - không rõ tiền đã đi hay chưa.
 *
 * Adapter có thể ném PayoutError (outcome "failed" | "unknown").
 *
 * Hợp đồng bắt buộc:
 *  - Phải idempotent theo `idempotencyKey`: gọi lại cùng một lệnh không được
 *    tạo giao dịch thứ hai.
 *  - Phải có `queryStatus(providerReference)` để phục vụ đối soát.
 */
class PayoutAdapter {
    /** Tên adapter: "mock" | "bank". */
    get name() {
        throw new Error("PayoutAdapter.name chưa được cài đặt");
    }

    /** Adapter có đủ cấu hình để hoạt động thật hay không. */
    isConfigured() {
        return false;
    }

    /**
     * Thực hiện lệnh chi trả.
     * @param {PayoutInstruction} instruction
     * @returns {Promise<PayoutResult>}
     */
    // eslint-disable-next-line no-unused-vars
    async payout(instruction) {
        throw new Error("PayoutAdapter.payout chưa được cài đặt");
    }

    /**
     * Tra cứu trạng thái một giao dịch đã gửi (dùng khi pending/timeout).
     * @param {string} providerReference
     * @returns {Promise<PayoutResult>}
     */
    // eslint-disable-next-line no-unused-vars
    async queryStatus(providerReference) {
        throw new Error("PayoutAdapter.queryStatus chưa được cài đặt");
    }
}

module.exports = PayoutAdapter;
