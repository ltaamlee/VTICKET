const asyncHandler = require("../../../utils/asyncHandler");
const sendResponse = require("../../../utils/sendResponse");
const bankService = require("../../../services/bank/bank.service");

class BankController {
    constructor(service = bankService) {
        this.bankService = service;
    }

    getBanks = asyncHandler(async (req, res) => {
        const banks = this.bankService.listBanks({
            refresh: req.query.refresh === "true",
        });

        return sendResponse(res, 200, "Lấy danh sách ngân hàng thành công", {
            banks,
            meta: this.bankService.getCatalogMeta(),
        });
    });

    getBankDetail = asyncHandler(async (req, res) => {
        const bank = this.bankService.requireBankByBin(req.params.bin);
        return sendResponse(res, 200, "Lấy thông tin ngân hàng thành công", { bank });
    });
}

const instance = new BankController();
instance.list = instance.getBanks;
instance.detail = instance.getBankDetail;

module.exports = instance;
