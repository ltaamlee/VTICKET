const asyncHandler = require("../../../utils/asyncHandler");
const sendResponse = require("../../../utils/sendResponse");
const bankAccountService = require("../../../services/wallet/bankAccount.service");

/**
 * Tài khoản ngân hàng nhận tiền của chính người dùng đang đăng nhập.
 * Mọi thao tác đều giới hạn trong tài khoản của req.user.id.
 */
class BankAccountController {
    constructor(service = bankAccountService) {
        this.bankAccountService = service;
    }

    // GET /wallet/bank-accounts
    list = asyncHandler(async (req, res) => {
        const result = await this.bankAccountService.listBankAccounts(req.user.id);
        return sendResponse(res, 200, "Lấy danh sách tài khoản ngân hàng thành công", result);
    });

    // POST /wallet/bank-accounts
    create = asyncHandler(async (req, res) => {
        const account = await this.bankAccountService.createBankAccount(req.user.id, {
            bankBin: req.body.bankBin,
            bankCode: req.body.bankCode,
            accountNumber: req.body.accountNumber,
            accountName: req.body.accountName,
            isDefault: req.body.isDefault,
        });
        return sendResponse(res, 201, "Đã thêm tài khoản ngân hàng", account);
    });

    // PUT /wallet/bank-accounts/:id
    update = asyncHandler(async (req, res) => {
        const account = await this.bankAccountService.updateBankAccount(
            req.user.id,
            req.params.id,
            {
                bankBin: req.body.bankBin,
                bankCode: req.body.bankCode,
                accountNumber: req.body.accountNumber,
                accountName: req.body.accountName,
                isDefault: req.body.isDefault,
            }
        );
        return sendResponse(res, 200, "Đã cập nhật tài khoản ngân hàng", account);
    });

    // POST /wallet/bank-accounts/:id/default
    setDefault = asyncHandler(async (req, res) => {
        const account = await this.bankAccountService.setDefaultBankAccount(
            req.user.id,
            req.params.id
        );
        return sendResponse(res, 200, "Đã đặt làm tài khoản mặc định", account);
    });

    // DELETE /wallet/bank-accounts/:id
    remove = asyncHandler(async (req, res) => {
        const result = await this.bankAccountService.deleteBankAccount(
            req.user.id,
            req.params.id
        );
        return sendResponse(res, 200, "Đã xoá tài khoản ngân hàng", result);
    });
}

module.exports = new BankAccountController();
