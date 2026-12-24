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
    getWalletSummary = asyncHandler(async (req, res) => {
        const result = await this.walletService.getAdminWalletSummary();
        return sendResponse(res, 200, "Lấy thông tin ví hệ thống thành công", result);
    });

    // GET /admin/withdrawals
    getWithdrawals = asyncHandler(async (req, res) => {
        const result = await this.withdrawals.listAllWithdrawRequests({
            status: req.query.status,
            keyword: req.query.keyword,
            organizerId: req.query.organizerId,
            page: req.query.page,
            pageSize: req.query.pageSize,
        });
        return sendResponse(res, 200, "Lấy danh sách yêu cầu rút tiền thành công", result);
    });

    // GET /admin/withdrawals/:id - chi tiết + QR VietQR (không kèm sổ cái ví)
    getWithdrawalDetail = asyncHandler(async (req, res) => {
        const result = await this.withdrawals.getWithdrawDetail(req.params.id);
        return sendResponse(res, 200, "Lấy chi tiết yêu cầu rút tiền thành công", result);
    });

    // GET /admin/topups - giám sát các lượt nạp tiền vào ví
    listTopupRequests = asyncHandler(async (req, res) => {
        const result = await this.walletService.listAllTopups({
            status: req.query.status,
            keyword: req.query.keyword,
            page: req.query.page,
            pageSize: req.query.pageSize,
        });
        return sendResponse(res, 200, "Lấy danh sách lượt nạp tiền thành công", result);
    });

    // GET /admin/wallet/transactions - tra cứu sổ cái ví toàn hệ thống
    listWalletTransactions = asyncHandler(async (req, res) => {
        const result = await this.walletService.listWalletTransactions({
            walletId: req.query.walletId,
            userId: req.query.userId,
            type: req.query.type,
            status: req.query.status,
            fromDate: req.query.fromDate,
            toDate: req.query.toDate,
            page: req.query.page,
            pageSize: req.query.pageSize,
        });
        return sendResponse(res, 200, "Lấy lịch sử giao dịch ví thành công", result);
    });

    // POST /admin/withdrawals/:id/approve - duyệt yêu cầu rút tiền của Organizer
    approveWithdrawRequest = asyncHandler(async (req, res) => {
        const result = await this.withdrawals.approveWithdraw(req.params.id, req.user.id);
        return sendResponse(res, 200, "Đã duyệt yêu cầu rút tiền", result);
    });

    // POST /admin/withdrawals/:id/reject - từ chối yêu cầu rút tiền của Organizer
    rejectWithdrawRequest = asyncHandler(async (req, res) => {
        const result = await this.withdrawals.rejectWithdraw(req.params.id, req.user.id, {
            reason: req.body?.reason,
        });
        return sendResponse(res, 200, "Đã từ chối yêu cầu rút tiền", result);
    });

    // POST /admin/withdrawals/:id/reconcile - đối soát với provider khi treo/timeout
    reconcileWithdrawRequest = asyncHandler(async (req, res) => {
        const dryRun = req.query.dryRun === "true";
        const result = await this.withdrawals.reconcileWithdrawal(req.params.id, {
            dryRun,
        });
        return sendResponse(res, 200, "Đã đối soát yêu cầu rút tiền", result);
    });
}

const instance = new AdminWithdrawController();
Object.assign(instance, {
    summary: instance.getWalletSummary,
    list: instance.getWithdrawals,
    detail: instance.getWithdrawalDetail,
    approve: instance.approveWithdrawRequest,
    reject: instance.rejectWithdrawRequest,
    reconcile: instance.reconcileWithdrawRequest,
    listTopups: instance.listTopupRequests,
    transactions: instance.listWalletTransactions,
});

module.exports = instance;
