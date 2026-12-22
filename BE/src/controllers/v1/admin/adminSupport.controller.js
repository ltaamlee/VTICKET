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

    listSupportEmails = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.getEmails({
            page: req.query.page,
            pageSize: req.query.pageSize,
            keyword: req.query.keyword,
            status: req.query.status,
        });
        return sendResponse(res, 200, "Lấy danh sách email hỗ trợ thành công", result);
    });

    getSupportEmailDetail = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.getEmailDetail(req.params.id);
        return sendResponse(res, 200, "Lấy chi tiết email hỗ trợ thành công", result);
    });

    sendSupportEmail = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.sendEmail(req.user.id, {
            recipientId: req.body.recipientId,
            subject: req.body.subject,
            contentHtml: req.body.contentHtml,
        });
        return sendResponse(res, 201, "Đã gửi email hỗ trợ", result);
    });

    getSupportStats = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.getEmailStats();
        return sendResponse(res, 200, "Lấy thống kê hỗ trợ thành công", result);
    });

    listSupportTickets = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.listTickets({
            page: req.query.page,
            pageSize: req.query.pageSize,
            keyword: req.query.keyword,
            status: req.query.status,
            folder: req.query.folder,
        });
        return sendResponse(res, 200, "Lấy danh sách yêu cầu hỗ trợ thành công", result);
    });

    getSupportTicketDetail = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.getTicketDetail(req.params.id);
        return sendResponse(res, 200, "Lấy chi tiết yêu cầu hỗ trợ thành công", result);
    });

    updateSupportTicketStatus = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.updateTicketStatus(
            req.params.id,
            req.body?.status
        );
        return sendResponse(res, 200, "Đã cập nhật trạng thái yêu cầu hỗ trợ", result);
    });

    markSupportTicketRead = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.markTicketRead(req.params.id);
        return sendResponse(res, 200, "Đã đánh dấu đã đọc", result);
    });

    setSupportTicketStarred = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.setTicketStarred(
            req.params.id,
            req.body?.starred
        );
        return sendResponse(res, 200, "Đã cập nhật đánh dấu quan trọng", result);
    });

    deleteSupportTicket = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.setTicketDeleted(req.params.id, true);
        return sendResponse(res, 200, "Đã chuyển vào thùng rác", result);
    });

    restoreSupportTicket = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.setTicketDeleted(req.params.id, false);
        return sendResponse(res, 200, "Đã khôi phục yêu cầu", result);
    });

    replySupportTicket = asyncHandler(async (req, res) => {
        const result = await this.adminSupportService.replyToTicket(req.user.id, req.params.id, {
            subject: req.body?.subject,
            contentHtml: req.body?.contentHtml,
        });
        return sendResponse(res, 201, "Đã gửi phản hồi", result);
    });
}

const instance = new AdminSupportController();
Object.assign(instance, {
    stats: instance.getSupportStats,
    list: instance.listSupportEmails,
    detail: instance.getSupportEmailDetail,
    send: instance.sendSupportEmail,
    tickets: instance.listSupportTickets,
    ticketDetail: instance.getSupportTicketDetail,
    updateTicket: instance.updateSupportTicketStatus,
    markTicketRead: instance.markSupportTicketRead,
    starTicket: instance.setSupportTicketStarred,
    deleteTicket: instance.deleteSupportTicket,
    restoreTicket: instance.restoreSupportTicket,
    replyTicket: instance.replySupportTicket,
});

module.exports = instance;