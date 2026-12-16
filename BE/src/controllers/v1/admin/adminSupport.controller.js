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

    // GET /admin/support/tickets - hộp thư hỗ trợ theo folder (INBOX/UNREAD/SENT/TRASH)
    tickets = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.listTickets({
            page: req.query.page,
            keyword: req.query.keyword,
            status: req.query.status,
            folder: req.query.folder,
        });
        return sendResponse(res, 200, "Lấy danh sách yêu cầu hỗ trợ thành công", result);
    });

    // GET /admin/support/tickets/:id
    ticketDetail = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.getTicketDetail(req.params.id);
        return sendResponse(res, 200, "Lấy chi tiết yêu cầu hỗ trợ thành công", result);
    });

    // PATCH /admin/support/tickets/:id/status
    updateTicket = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.updateTicketStatus(
            req.params.id,
            req.body?.status
        );
        return sendResponse(res, 200, "Đã cập nhật trạng thái yêu cầu hỗ trợ", result);
    });

    // PATCH /admin/support/tickets/:id/read - đánh dấu đã đọc
    markTicketRead = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.markTicketRead(req.params.id);
        return sendResponse(res, 200, "Đã đánh dấu đã đọc", result);
    });

    // PATCH /admin/support/tickets/:id/star - bật/tắt sao quan trọng
    starTicket = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.setTicketStarred(
            req.params.id,
            req.body?.starred
        );
        return sendResponse(res, 200, "Đã cập nhật đánh dấu quan trọng", result);
    });

    // PATCH /admin/support/tickets/:id/delete - xóa mềm
    deleteTicket = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.setTicketDeleted(req.params.id, true);
        return sendResponse(res, 200, "Đã chuyển vào thùng rác", result);
    });

    // PATCH /admin/support/tickets/:id/restore - khôi phục
    restoreTicket = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.setTicketDeleted(req.params.id, false);
        return sendResponse(res, 200, "Đã khôi phục yêu cầu", result);
    });

    // POST /admin/support/tickets/:id/reply - lưu phản hồi rồi gửi email
    replyTicket = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.replyToTicket(req.user.id, req.params.id, {
            subject: req.body?.subject,
            contentHtml: req.body?.contentHtml,
        });
        return sendResponse(res, 201, "Đã gửi phản hồi", result);
    });
}

module.exports = new AdminSupportController();
