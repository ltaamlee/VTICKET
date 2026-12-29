const asyncHandler = require("../../../utils/asyncHandler");
const sendResponse = require("../../../utils/sendResponse");
const revenueService = require("../../../services/revenue/revenue.service");

/**
 * REVENUE - báo cáo doanh thu (chỉ đọc).
 */
class RevenueController {
    // GET /admin/revenue
    getAdminReport = asyncHandler(async (req, res) => {
        const result = await revenueService.getAdminReport({
            organizerId: req.query.organizerId,
            eventId: req.query.eventId,
            startDate: req.query.startDate,
            endDate: req.query.endDate,
        });
        return sendResponse(res, 200, "Lấy báo cáo doanh thu thành công", result);
    });

    // GET /organizer/revenue
    getOrganizerReport = asyncHandler(async (req, res) => {
        const result = await revenueService.getOrganizerReport(req.user.id, {
            eventId: req.query.eventId,
            startDate: req.query.startDate,
            endDate: req.query.endDate,
        });
        return sendResponse(res, 200, "Lấy báo cáo doanh thu thành công", result);
    });
}

module.exports = new RevenueController();
