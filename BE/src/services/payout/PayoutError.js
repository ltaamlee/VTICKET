/**
 * Lỗi tích hợp payout: adapter trả lỗi hoặc timeout khi gọi provider chi trả.
 *
 * `outcome` cho biết tiền đã đi hay chưa - đây là điểm quan trọng nhất:
 *  - "failed":   provider chắc chắn chưa chuyển tiền -> có thể hoàn tiền giữ.
 *  - "unknown":  timeout/lỗi mạng, KHÔNG biết provider đã chuyển hay chưa ->
 *                tuyệt đối không hoàn tiền ngay, phải đối soát (reconcile)
 *                với provider trước để tránh chuyển hai lần.
 */
class PayoutError extends Error {
    constructor(message, { outcome = "unknown", providerReference = null, cause = null } = {}) {
        super(message);
        this.name = "PayoutError";
        this.outcome = outcome === "failed" ? "failed" : "unknown";
        this.providerReference = providerReference;
        this.cause = cause;
    }
}

module.exports = PayoutError;
