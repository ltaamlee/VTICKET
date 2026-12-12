const asyncHandler = require("../../../utils/asyncHandler");
const sendResponse = require("../../../utils/sendResponse");
const walletService = require("../../../services/wallet/wallet.service");

/**
 * Admin quản lý ví hệ thống và các yêu cầu rút tiền của mọi vai trò.
 */
class AdminWithdrawController {
    constructor(service = walletService) {
        this.walletService = service;
    }

    // GET /admin/wallet
    summary = asyncHandler(async (req, res) => {
        const result = await this.walletService.getAdminWalletSummary();
        return sendResponse(res, 200, "Lấy thông tin ví hệ thống thành công", result);
    });

    // GET /admin/withdrawals
    list = asyncHandler(async (req, res) => {
        const result = await this.walletService.listAllWithdrawRequests({
            status: req.query.status,
            keyword: req.query.keyword,
            page: req.query.page,
        });
        return sendResponse(res, 200, "Lấy danh sách yêu cầu rút tiền thành công", result);
    });

    // PUT /admin/withdrawals/:id/approve
    approve = asyncHandler(async (req, res) => {
        const result = await this.walletService.approveWithdraw(
            req.user.id,
            req.params.id,
            req.body.note
        );
        return sendResponse(res, 200, "Đã duyệt yêu cầu rút tiền", result);
    });

    // PUT /admin/withdrawals/:id/paid
    markPaid = asyncHandler(async (req, res) => {
        const result = await this.walletService.markWithdrawPaid(req.user.id, req.params.id, {
            transferRef: req.body.transferRef,
            note: req.body.note,
        });
        return sendResponse(res, 200, "Đã xác nhận chuyển khoản", result);
    });

    // PUT /admin/withdrawals/:id/reject
    reject = asyncHandler(async (req, res) => {
        const result = await this.walletService.rejectWithdraw(
            req.user.id,
            req.params.id,
            req.body.reason
        );
        return sendResponse(res, 200, "Đã từ chối yêu cầu rút tiền", result);
    });

    // GET /admin/topups
    listTopups = asyncHandler(async (req, res) => {
        const result = await this.walletService.listAllTopups({
            status: req.query.status,
            keyword: req.query.keyword,
            page: req.query.page,
        });
        return sendResponse(res, 200, "Lấy danh sách lượt nạp tiền thành công", result);
    });

    // POST /admin/wallets/:userId/adjust
    adjust = asyncHandler(async (req, res) => {
        const result = await this.walletService.adjustBalance(req.user.id, {
            userId: req.params.userId,
            amount: req.body.amount,
            reason: req.body.reason,
        });
        return sendResponse(res, 200, "Đã điều chỉnh số dư ví", result);
    });
}

module.exports = new AdminWithdrawController();
