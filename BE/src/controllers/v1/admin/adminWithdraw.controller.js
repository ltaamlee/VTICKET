const asyncHandler = require("../../../utils/asyncHandler");
const sendResponse = require("../../../utils/sendResponse");
const walletService = require("../../../services/wallet/wallet.service");
const withdrawalService = require("../../../services/wallet/withdrawal.service");

/**
 * Admin GIÁM SÁT các yêu cầu rút tiền và ví hệ thống.
 *
 * Không có endpoint nào cho phép admin sửa số dư ví người dùng hay tự đánh dấu
 * một yêu cầu rút là "đã chi trả": chi trả do payout adapter thực hiện, admin
 * chỉ xem và đối soát (reconcile) khi provider treo/timeout.
 */
class AdminWithdrawController {
    constructor(service = walletService, withdrawals = withdrawalService) {
        this.walletService = service;
        this.withdrawals = withdrawals;
    }

    // GET /admin/wallet
    summary = asyncHandler(async (req, res) => {
        const result = await this.walletService.getAdminWalletSummary();
        return sendResponse(res, 200, "Lấy thông tin ví hệ thống thành công", result);
    });

    // GET /admin/withdrawals
    list = asyncHandler(async (req, res) => {
        const result = await this.withdrawals.listAllWithdrawRequests({
            status: req.query.status,
            keyword: req.query.keyword,
            organizerId: req.query.organizerId,
            page: req.query.page,
        });
        return sendResponse(res, 200, "Lấy danh sách yêu cầu rút tiền thành công", result);
    });

    // GET /admin/withdrawals/:id - chi tiết + QR VietQR (không kèm sổ cái ví)
    detail = asyncHandler(async (req, res) => {
        const result = await this.withdrawals.getWithdrawDetail(req.params.id);
        return sendResponse(res, 200, "Lấy chi tiết yêu cầu rút tiền thành công", result);
    });

    // GET /admin/topups - giám sát các lượt nạp tiền vào ví
    listTopups = asyncHandler(async (req, res) => {
        const result = await this.walletService.listAllTopups({
            status: req.query.status,
            keyword: req.query.keyword,
            page: req.query.page,
        });
        return sendResponse(res, 200, "Lấy danh sách lượt nạp tiền thành công", result);
    });

    // POST /admin/withdrawals/:id/approve - duyệt yêu cầu rút tiền của Organizer
    approve = asyncHandler(async (req, res) => {
        const result = await this.withdrawals.approveWithdraw(req.params.id, req.user.id);
        return sendResponse(res, 200, "Đã duyệt yêu cầu rút tiền", result);
    });

    // POST /admin/withdrawals/:id/reject - từ chối yêu cầu rút tiền của Organizer
    reject = asyncHandler(async (req, res) => {
        const result = await this.withdrawals.rejectWithdraw(req.params.id, req.user.id, {
            reason: req.body?.reason,
        });
        return sendResponse(res, 200, "Đã từ chối yêu cầu rút tiền", result);
    });

    // POST /admin/withdrawals/:id/reconcile - đối soát với provider khi treo/timeout
    reconcile = asyncHandler(async (req, res) => {
        const dryRun = req.query.dryRun === "true";
        const result = await this.withdrawals.reconcileWithdrawal(req.params.id, {
            dryRun,
        });
        return sendResponse(res, 200, "Đã đối soát yêu cầu rút tiền", result);
    });
}

module.exports = new AdminWithdrawController();
