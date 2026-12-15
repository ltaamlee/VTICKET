/**
 * MockPayoutAdapter - Mô phỏng chi trả, KHÔNG chuyển tiền thật.
 *
 * Dùng cho Sandbox và Staging (PAYOUT_PROVIDER=mock).
 *
 * Cách điều khiển kết quả (không cần sửa code):
 *  - Mặc định: thành công.
 *  - MOCK_PAYOUT_OUTCOME=failed  -> trả "failed" (đã xác nhận chưa chuyển tiền).
 *  - MOCK_PAYOUT_OUTCOME=timeout -> ném PayoutError outcome "unknown"
 *                                  (tiền CÓ THỂ đã đi, phải đối soát).
 *  - MOCK_PAYOUT_OUTCOME=pending -> trả "pending" (đối soát sau sẽ thành công).
 *
 * Hoặc chỉ định theo từng giao dịch qua `instruction.metadata.mockOutcome`
 * (dùng trong test).
 *
 * Idempotent: cùng idempotencyKey luôn trả lại đúng kết quả đã tạo trước đó.
 */

const PayoutAdapter = require("./PayoutAdapter");
const PayoutError = require("./PayoutError");

// Kết quả đã tạo theo idempotencyKey (giả lập "bên provider nhớ giao dịch").
const results = new Map();

function buildReference(idempotencyKey) {
    const tail = String(idempotencyKey || "").replace(/[^a-zA-Z0-9]/g, "").slice(-10).toUpperCase();
    return `MOCK-${tail || Date.now().toString(36).toUpperCase()}`;
}

function resolveOutcome(instruction) {
    const fromInstruction = instruction?.metadata?.mockOutcome;
    if (fromInstruction) return String(fromInstruction);
    return String(process.env.MOCK_PAYOUT_OUTCOME || "succeeded").toLowerCase();
}

class MockPayoutAdapter extends PayoutAdapter {
    get name() {
        return "mock";
    }

    isConfigured() {
        return true;
    }

    async payout(instruction) {
        const key = instruction?.idempotencyKey;
        if (!key) {
            throw new PayoutError("Thiếu idempotencyKey cho lệnh chi trả");
        }

        // Đã xử lý trước đó: trả lại đúng kết quả cũ (không chi trả hai lần).
        if (results.has(key)) {
            return { ...results.get(key), idempotentReplay: true };
        }

        const reference = buildReference(key);
        const outcome = resolveOutcome(instruction);

        if (outcome === "failed") {
            const result = {
                status: "failed",
                providerReference: reference,
                failureReason: "MOCK: ngân hàng từ chối giao dịch",
            };
            results.set(key, result);
            return { ...result };
        }

        if (outcome === "timeout") {
            // Không lưu kết quả: timeout nghĩa là "không biết".
            throw new PayoutError("MOCK: timeout khi gọi payout provider", {
                outcome: "unknown",
                providerReference: reference,
            });
        }

        if (outcome === "pending") {
            const result = { status: "pending", providerReference: reference };
            results.set(key, result);
            return { ...result };
        }

        const result = { status: "succeeded", providerReference: reference };
        results.set(key, result);
        return { ...result };
    }

    async queryStatus(providerReference) {
        // Đối soát: giao dịch đã được mock ghi nhận thì coi như đã chuyển tiền.
        const found = [...results.values()].find(
            (item) => item.providerReference === providerReference
        );
        if (!found) {
            return { status: "unknown", providerReference };
        }
        // "pending" trước đó -> đối soát xác nhận đã hoàn tất.
        return {
            status: found.status === "failed" ? "failed" : "succeeded",
            providerReference,
            failureReason: found.failureReason || null,
        };
    }
}

// Chỉ dùng cho test: xoá bộ nhớ mô phỏng giữa các ca.
MockPayoutAdapter.reset = () => results.clear();

module.exports = MockPayoutAdapter;
