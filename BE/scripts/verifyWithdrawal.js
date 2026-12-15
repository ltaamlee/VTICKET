/**
 * Kiểm tra hệ thống rút tiền ví trên database thật (Sandbox/Staging).
 *
 * Chỉ dùng MockPayoutAdapter - KHÔNG chuyển tiền thật.
 * Mọi dữ liệu do script tạo ra đều được xoá lại ở cuối.
 *
 * Chạy:  node scripts/verifyWithdrawal.js
 */

process.env.PAYOUT_PROVIDER = process.env.PAYOUT_PROVIDER || "mock";

const prisma = require("../src/config/prisma");
const withdrawal = require("../src/services/wallet/withdrawal.service");
const walletService = require("../src/services/wallet/wallet.service");
const MockPayoutAdapter = require("../src/services/payout/MockPayoutAdapter");

let passed = 0;
let failed = 0;

async function test(name, fn) {
    try {
        await fn();
        passed += 1;
        console.log(`  PASS  ${name}`);
    } catch (error) {
        failed += 1;
        console.log(`  FAIL  ${name}`);
        console.log(`        ${error.message}`);
    }
}

function assert(condition, message) {
    if (!condition) throw new Error(message || "Điều kiện không đúng");
}

function eq(actual, expected, label) {
    assert(
        actual === expected,
        `${label}: mong ${expected}, nhận ${actual}`
    );
}

// ---------- dữ liệu thử ----------

async function findUserRole(roleName) {
    const role = await prisma.role.findFirst({ where: { roleName } });
    return role;
}

async function setupUser({ suffix, roleName = "USER" }) {
    const role = await findUserRole(roleName);
    assert(role, `Thiếu role ${roleName}`);
    const email = `withdraw-test-${suffix}-${Date.now()}@example.test`;
    const user = await prisma.user.create({
        data: {
            email,
            password: "x",
            roleId: role.id,
            status: "ACTIVE",
        },
    });
    const account = await prisma.userBankAccount.create({
        data: {
            userId: user.id,
            bankBin: "970436",
            bankCode: "VCB",
            bankName: "Vietcombank",
            accountNumber: "0123456789",
            accountName: "NGUYEN VAN TEST",
            isDefault: true,
        },
    });
    return { user, account };
}

async function cleanupUser(userId) {
    const wallet = await prisma.wallet.findUnique({ where: { userId } });
    if (wallet) {
        await prisma.walletTransaction.deleteMany({ where: { walletId: wallet.id } });
        await prisma.withdrawRequest.deleteMany({ where: { walletId: wallet.id } });
        await prisma.walletTopup.deleteMany({ where: { walletId: wallet.id } });
        await prisma.wallet.delete({ where: { id: wallet.id } });
    }
    await prisma.userBankAccount.deleteMany({ where: { userId } });
    await prisma.notification.deleteMany({ where: { userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
}

async function main() {
    console.log("== Kiểm tra transaction của MongoDB ==");
    await test("Prisma $transaction chạy được trên MongoDB replica set", async () => {
        const result = await prisma.$transaction(async (tx) => {
            const count = await tx.role.count();
            return count;
        });
        assert(result >= 0, "không đọc được trong transaction");
    });

    console.log("\n== Các kịch bản rút tiền ==");

    const { user, account } = await setupUser({ suffix: "main" });
    const other = await setupUser({ suffix: "other" });
    const adapter = new MockPayoutAdapter();

    try {
        // Nạp 1.000.000 đ qua WalletService (ghi có có sổ cái).
        await prisma.$transaction(async (tx) => {
            await walletService.creditWallet(tx, {
                userId: user.id,
                amount: 1_000_000,
                type: "WALLET_TOPUP",
                description: "test topup",
                idempotencyKey: `TEST_TOPUP:${user.id}`,
            });
        });

        let firstRequestId = null;

        // 1. Rút thành công
        await test("1. Rút tiền thành công -> PAID, trừ ví đúng một lần", async () => {
            const result = await withdrawal.requestWithdraw(user.id, {
                bankAccountId: account.id,
                amount: 200_000,
                idempotencyKey: "key-success",
            }, { adapter });
            firstRequestId = result.request.id;
            eq(result.request.status, "PAID", "trạng thái yêu cầu");

            const wallet = await prisma.wallet.findUnique({ where: { userId: user.id } });
            eq(wallet.balance, 800_000, "số dư");
            eq(wallet.frozenBalance, 0, "tiền giữ");
            eq(wallet.totalWithdrawn, 200_000, "tổng đã rút");

            const paid = await prisma.walletTransaction.count({
                where: { walletId: wallet.id, idempotencyKey: `WITHDRAW_PAID:${result.request.id}` },
            });
            eq(paid, 1, "số dòng sổ cái chi trả");
        });

        // 2. Số dư không đủ
        await test("2. Số dư không đủ -> báo lỗi, ví không đổi", async () => {
            let error = null;
            try {
                await withdrawal.requestWithdraw(user.id, {
                    bankAccountId: account.id,
                    amount: 900_000,
                }, { adapter });
            } catch (err) {
                error = err;
            }
            assert(error, "phải báo lỗi");
            const wallet = await prisma.wallet.findUnique({ where: { userId: user.id } });
            eq(wallet.balance, 800_000, "số dư");
            eq(wallet.frozenBalance, 0, "tiền giữ");
        });

        // 3. Tài khoản ngân hàng không hợp lệ / của người khác
        await test("3. Dùng tài khoản ngân hàng của người khác -> bị chặn", async () => {
            let error = null;
            try {
                await withdrawal.requestWithdraw(user.id, {
                    bankAccountId: other.account.id,
                    amount: 100_000,
                }, { adapter });
            } catch (err) {
                error = err;
            }
            assert(error && /tài khoản ngân hàng/i.test(error.message), "phải báo lỗi tài khoản");
        });

        // 4. Gửi trùng (idempotency)
        await test("4. Gửi trùng cùng idempotencyKey -> trả lại yêu cầu cũ, không trừ thêm", async () => {
            const replay = await withdrawal.requestWithdraw(user.id, {
                bankAccountId: account.id,
                amount: 200_000,
                idempotencyKey: "key-success",
            }, { adapter });
            eq(replay.idempotentReplay, true, "đánh dấu replay");
            eq(replay.request.id, firstRequestId, "id yêu cầu");
            const wallet = await prisma.wallet.findUnique({ where: { userId: user.id } });
            eq(wallet.balance, 800_000, "số dư không đổi");
        });

        // 5. Hai yêu cầu song song không vượt số dư
        await test("5. Hai yêu cầu song song không vượt quá số dư", async () => {
            const amount = 500_000; // chỉ đủ cho MỘT yêu cầu (800k)
            const results = await Promise.allSettled([
                withdrawal.requestWithdraw(user.id, { bankAccountId: account.id, amount }, { adapter }),
                withdrawal.requestWithdraw(user.id, { bankAccountId: account.id, amount }, { adapter }),
            ]);
            const ok = results.filter((r) => r.status === "fulfilled").length;
            eq(ok, 1, "số yêu cầu thành công");

            const wallet = await prisma.wallet.findUnique({ where: { userId: user.id } });
            eq(wallet.balance, 300_000, "số dư");
            eq(wallet.frozenBalance, 0, "tiền giữ");
        });
    } finally {
        await cleanupUser(user.id);
        await cleanupUser(other.user.id);
    }

    // 6. Payout thất bại -> hoàn tiền
    const failCtx = await setupUser({ suffix: "fail" });
    try {
        await prisma.$transaction(async (tx) => {
            await walletService.creditWallet(tx, {
                userId: failCtx.user.id,
                amount: 500_000,
                type: "WALLET_TOPUP",
                description: "test topup",
                idempotencyKey: `TEST_TOPUP:${failCtx.user.id}`,
            });
        });
        const failingAdapter = {
            name: "mock",
            async payout() {
                return { status: "failed", providerReference: "MOCK-FAIL", failureReason: "test fail" };
            },
        };
        await test("6. Payout thất bại -> FAILED, hoàn tiền giữ đúng một lần", async () => {
            const result = await withdrawal.requestWithdraw(failCtx.user.id, {
                bankAccountId: failCtx.account.id,
                amount: 300_000,
            }, { adapter: failingAdapter });
            eq(result.request.status, "FAILED", "trạng thái");

            const wallet = await prisma.wallet.findUnique({ where: { userId: failCtx.user.id } });
            eq(wallet.balance, 500_000, "số dư được hoàn");
            eq(wallet.frozenBalance, 0, "tiền giữ đã giải phóng");
            eq(wallet.totalWithdrawn, 0, "chưa rút được");

            const refunds = await prisma.walletTransaction.count({
                where: { walletId: wallet.id, idempotencyKey: `WITHDRAW_REFUND:${result.request.id}` },
            });
            eq(refunds, 1, "số dòng hoàn tiền");

            // Hoàn tiền lần hai (gọi reconcile lại) không được cộng thêm.
            await withdrawal.reconcileWithdrawal(result.request.id, { adapter: failingAdapter });
            const after = await prisma.wallet.findUnique({ where: { userId: failCtx.user.id } });
            eq(after.balance, 500_000, "số dư sau reconcile lặp");
        });

        // 7. Timeout -> không coi là thất bại, tiền vẫn giữ
        const timeoutAdapter = {
            name: "mock",
            async payout() {
                const PayoutError = require("../src/services/payout/PayoutError");
                throw new PayoutError("timeout", { outcome: "unknown", providerReference: "MOCK-TIMEOUT" });
            },
            async queryStatus(reference) {
                return { status: "succeeded", providerReference: reference };
            },
        };
        await test("7. Timeout -> PROCESSING, giữ tiền, KHÔNG hoàn tiền", async () => {
            const result = await withdrawal.requestWithdraw(failCtx.user.id, {
                bankAccountId: failCtx.account.id,
                amount: 100_000,
            }, { adapter: timeoutAdapter });
            eq(result.request.status, "PROCESSING", "trạng thái");

            const wallet = await prisma.wallet.findUnique({ where: { userId: failCtx.user.id } });
            eq(wallet.balance, 500_000, "số dư giữ nguyên");
            eq(wallet.frozenBalance, 100_000, "tiền đang giữ");

            // Đối soát: provider xác nhận đã chuyển -> hoàn tất đúng một lần.
            const reconciled = await withdrawal.reconcileWithdrawal(result.request.id, {
                adapter: timeoutAdapter,
            });
            eq(reconciled.outcome, "PAID", "kết quả đối soát");

            const after = await prisma.wallet.findUnique({ where: { userId: failCtx.user.id } });
            eq(after.balance, 400_000, "số dư sau đối soát");
            eq(after.frozenBalance, 0, "tiền giữ sau đối soát");

            // Đối soát lặp lại không trừ thêm.
            await withdrawal.reconcileWithdrawal(result.request.id, { adapter: timeoutAdapter });
            const again = await prisma.wallet.findUnique({ where: { userId: failCtx.user.id } });
            eq(again.balance, 400_000, "số dư không đổi khi đối soát lặp");
        });

        // 8. Huỷ yêu cầu -> hoàn tiền
        await test("8. Huỷ yêu cầu -> CANCELLED, hoàn tiền đúng một lần", async () => {
            const pendingAdapter = {
                name: "mock",
                async payout() {
                    return { status: "pending", providerReference: "MOCK-PENDING" };
                },
            };
            const result = await withdrawal.requestWithdraw(failCtx.user.id, {
                bankAccountId: failCtx.account.id,
                amount: 50_000,
            }, { adapter: pendingAdapter });
            eq(result.request.status, "PROCESSING", "trạng thái ban đầu");

            await withdrawal.cancelWithdraw(failCtx.user.id, result.request.id);

            const wallet = await prisma.wallet.findUnique({ where: { userId: failCtx.user.id } });
            eq(wallet.balance, 400_000, "số dư");
            eq(wallet.frozenBalance, 0, "tiền giữ");

            let error = null;
            try {
                await withdrawal.cancelWithdraw(failCtx.user.id, result.request.id);
            } catch (err) {
                error = err;
            }
            assert(error, "huỷ lần hai phải báo lỗi");
        });
    } finally {
        await cleanupUser(failCtx.user.id);
    }

    // 12. Adapter mặc định theo môi trường
    await test("12. PAYOUT_PROVIDER=mock -> MockPayoutAdapter", async () => {
        process.env.PAYOUT_PROVIDER = "mock";
        const { getPayoutAdapter, getProviderName } = require("../src/services/payout");
        eq(getProviderName(), "mock", "tên provider");
        eq(getPayoutAdapter().name, "mock", "tên adapter");
    });

    console.log(`\nKết quả: ${passed} pass, ${failed} fail`);
    await prisma.$disconnect();
    process.exitCode = failed ? 1 : 0;
}

main().catch(async (error) => {
    console.error("Lỗi khi chạy kiểm tra:", error);
    await prisma.$disconnect();
    process.exitCode = 1;
});
