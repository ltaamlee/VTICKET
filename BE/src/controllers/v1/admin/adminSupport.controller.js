const asyncHandler = require("../../../utils/asyncHandler");
const sendResponse = require("../../../utils/sendResponse");
const adminSupportService = require("../../../services/admin/adminSupport.service");

/**
 * Admin hỗ trợ khách hàng qua email: xem lịch sử, xem chi tiết, soạn và gửi.
 */
class AdminSupportController {
    constructor(service = adminSupportService) {
        this.adminSupportService = service;
    }

    // GET /admin/support/emails
    list = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.listEmails({
            page: req.query.page,
            keyword: req.query.keyword,
            status: req.query.status,
        });
        return sendResponse(res, 200, "Lấy danh sách email hỗ trợ thành công", result);
    });

    // GET /admin/support/emails/:id
    detail = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.getEmailDetail(req.params.id);
        return sendResponse(res, 200, "Lấy chi tiết email hỗ trợ thành công", result);
    });

    // POST /admin/support/emails
    send = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.sendEmail(req.user.id, {
            recipientId: req.body.recipientId,
            subject: req.body.subject,
            contentHtml: req.body.contentHtml,
        });
        return sendResponse(res, 201, "Đã gửi email hỗ trợ", result);
    });

    // GET /admin/support/stats
    stats = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.getStats();
        return sendResponse(res, 200, "Lấy thống kê hỗ trợ thành công", result);
    });
}

module.exports = new AdminSupportController();
