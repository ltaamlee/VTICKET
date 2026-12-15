const asyncHandler = require("../../../utils/asyncHandler");
const sendResponse = require("../../../utils/sendResponse");
const walletService = require("../../../services/wallet/wallet.service");
const withdrawalService = require("../../../services/wallet/withdrawal.service");

function resolveWalletPath(role) {
    if (role === "ORGANIZER") return "/organizer/wallet";
    if (role === "ADMIN") return "/admin/wallet";
    return "/wallet";
}

/**
 * Controller ví dùng chung: mọi vai trò đã đăng nhập (USER / ORGANIZER / ADMIN)
 * đều có ví riêng và có thể rút tiền.
 */
class WalletController {
    constructor(service = walletService, withdrawals = withdrawalService) {
        this.walletService = service;
        this.withdrawalService = withdrawals;
    }

    // GET /wallet
    overview = asyncHandler(async (req, res) => {
        const result = await this.walletService.getWalletOverview(req.user.id, {
            page: req.query.page,
            type: req.query.type,
            // Admin xem ví hệ thống (ví nhận phí sàn).
            platform: req.user.role === "ADMIN",
        });
        return sendResponse(res, 200, "Lấy thông tin ví thành công", result);
    });

    // GET /wallet/withdraw-policy
    // Chính sách rút tiền (hạn mức, phí) để FE xem trước - backend vẫn tính lại khi tạo.
    withdrawPolicy = asyncHandler(async (req, res) => {
        const policy = await this.withdrawalService.getWithdrawPolicy();
        return sendResponse(res, 200, "Lấy chính sách rút tiền thành công", policy);
    });

    // GET /wallet/withdrawals
    withdrawals = asyncHandler(async (req, res) => {
        const result = await this.withdrawalService.listWithdrawRequests(req.user.id, {
            page: req.query.page,
            status: req.query.status,
        });
        return sendResponse(res, 200, "Lấy danh sách yêu cầu rút tiền thành công", result);
    });

    // POST /wallet/withdrawals
    // Chỉ nhận tài khoản ngân hàng đã lưu + số tiền; mọi thông tin ngân hàng
    // do backend tự tra cứu và sao chép vào yêu cầu. Yêu cầu được gửi thẳng
    // sang payout adapter (không cần admin duyệt).
    createWithdrawal = asyncHandler(async (req, res) => {
        const result = await this.withdrawalService.requestWithdraw(req.user.id, {
            bankAccountId: req.body.bankAccountId,
            amount: req.body.amount,
            note: req.body.note,
            idempotencyKey:
                req.body.idempotencyKey || req.headers["idempotency-key"] || null,
        });
        return sendResponse(res, 201, "Đã tạo yêu cầu rút tiền", result);
    });

    // GET /wallet/withdrawals/:id
    withdrawalDetail = asyncHandler(async (req, res) => {
        const result = await this.withdrawalService.getWithdrawRequest(
            req.user.id,
            req.params.id
        );
        return sendResponse(res, 200, "Lấy chi tiết yêu cầu rút tiền thành công", result);
    });

    // POST /wallet/topups
    // Tạo lượt nạp ví và trả về form thanh toán SePay (giống luồng mua vé).
    createTopup = asyncHandler(async (req, res) => {
        const topup = await this.walletService.createTopup(req.user.id, req.body.amount);
        const paymentService = require("../../../services/payment/payment.service");
        const checkout = paymentService.checkoutFields(
            {
                id: topup.id,
                orderCode: topup.reference,
                userId: topup.userId,
                totalAmount: topup.amount,
            },
            {
                returnPath: `${resolveWalletPath(req.user.role)}?topup=${encodeURIComponent(topup.reference)}`,
                description: `Nap tien vao vi ${topup.reference}`,
            }
        );
        return sendResponse(res, 201, "Đã tạo lượt nạp tiền", {
            topup: { id: topup.id, reference: topup.reference, amount: topup.amount, expiresAt: topup.expiresAt },
            checkout,
        });
    });

    // POST /wallet/topups/payos
    // Tạo lượt nạp ví và trả về link thanh toán PayOS.
    createTopupPayos = asyncHandler(async (req, res) => {
        const payosService = require("../../../services/payment/payos.service");
        const result = await payosService.createPayosTopup({
            userId: req.user.id,
            role: req.user.role,
            amount: req.body.amount,
        });
        return sendResponse(res, 201, "Đã tạo lượt nạp tiền qua PayOS", result);
    });

    // GET /wallet/topups/:reference
    getTopup = asyncHandler(async (req, res) => {
        const topup = await this.walletService.getTopup(req.user.id, req.params.reference);
        return sendResponse(res, 200, "Lấy thông tin lượt nạp tiền thành công", { topup });
    });

    // POST /wallet/topups/:reference/sync
    // Đối soát lượt nạp với cổng thanh toán khi quay về mà IPN chưa tới.
    syncTopup = asyncHandler(async (req, res) => {
        const topup = await this.walletService.syncTopup(req.user.id, req.params.reference);
        return sendResponse(res, 200, "Đã đối soát lượt nạp tiền", {
            topup: { id: topup.id, reference: topup.reference, amount: topup.amount, status: topup.status },
        });
    });

    // POST /wallet/topups/:reference/payos/sync
    syncTopupPayos = asyncHandler(async (req, res) => {
        const payosService = require("../../../services/payment/payos.service");
        const result = await payosService.syncPayosTopup({
            userId: req.user.id,
            reference: req.params.reference,
        });
        return sendResponse(res, 200, "Đã đối soát nạp tiền qua PayOS", result);
    });

    // POST /wallet/withdrawals/:id/cancel
    cancelWithdrawal = asyncHandler(async (req, res) => {
        const result = await this.withdrawalService.cancelWithdraw(req.user.id, req.params.id);
        return sendResponse(res, 200, "Đã huỷ yêu cầu rút tiền", result);
    });
}

module.exports = new WalletController();
