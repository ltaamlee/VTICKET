const asyncHandler = require("../../../utils/asyncHandler");
const revenueService = require("../../../services/revenue/revenue.service");
const reportExport = require("../../../services/report/reportExport.service");

const fileBaseName = (prefix, report) => {
    const range = report?.dateRange || {};
    const from = range.startDate || "all";
    const to = range.endDate || "all";
    return `${prefix}-doanh-thu-${from}_${to}`;
};

/**
 * REVENUE EXPORT - tải báo cáo doanh thu ra file Excel/CSV.
 *
 * Dùng lại đúng số liệu của endpoint xem báo cáo (RevenueService), chỉ khác
 * định dạng trả về: file đính kèm thay vì JSON.
 */
class ReportController {
    // GET /admin/revenue/export?format=xlsx|csv
    exportAdminReport = asyncHandler(async (req, res) => {
        const report = await revenueService.getAdminReport({
            organizerId: req.query.organizerId,
            eventId: req.query.eventId,
            startDate: req.query.startDate,
            endDate: req.query.endDate,
        });
        return reportExport.sendReport(res, {
            baseName: fileBaseName("admin", report),
            tables: reportExport.buildRevenueTables(report, { isAdmin: true }),
            format: req.query.format,
        });
    });

    // GET /organizer/revenue/export?format=xlsx|csv
    exportOrganizerReport = asyncHandler(async (req, res) => {
        const report = await revenueService.getOrganizerReport(req.user.id, {
            eventId: req.query.eventId,
            startDate: req.query.startDate,
            endDate: req.query.endDate,
        });
        return reportExport.sendReport(res, {
            baseName: fileBaseName("organizer", report),
            tables: reportExport.buildRevenueTables(report, { isAdmin: false }),
            format: req.query.format,
        });
    });
}

module.exports = new ReportController();
