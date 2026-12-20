const asyncHandler = require("../../../utils/asyncHandler");
const sendResponse = require("../../../utils/sendResponse");
const bankService = require("../../../services/bank/bank.service");

/**
 * Danh mục ngân hàng dùng chung cho giao diện chọn ngân hàng (công khai).
 * Dữ liệu lấy từ danh mục chuẩn hoá trong RAM, không gọi VietQR mỗi request.
 */
class BankController {
    constructor(service = bankService) {
        this.bankService = service;
    }

    // GET /banks
    list = asyncHandler(async (req, res) => {
        const banks = this.bankService.listBanks({
            // ?refresh=true để buộc làm mới từ VietQR (dùng cho cron/admin).
            refresh: req.query.refresh === "true",
        });

        return sendResponse(res, 200, "Lấy danh sách ngân hàng thành công", {
            banks,
            meta: this.bankService.getCatalogMeta(),
        });
    });

    // GET /banks/:bin
    detail = asyncHandler(async (req, res) => {
        const bank = this.bankService.requireBankByBin(req.params.bin);
        return sendResponse(res, 200, "Lấy thông tin ngân hàng thành công", { bank });
    });
}

module.exports = new BankController();
