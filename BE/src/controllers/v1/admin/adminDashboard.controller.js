const adminDashboardService = require('../../../services/admin/adminDashboard.service');

class AdminDashboardController {
    async getDashboardData(req, res, next) {
        try {
            const dashboardData = await adminDashboardService.getDashboardData({
                page: req.query.page,
                pageSize: req.query.pageSize,
                startDate: req.query.startDate,
                endDate: req.query.endDate,
            });
            res.status(200).json({
                success: true,
                message: 'Lấy dữ liệu dashboard thành công',
                data: dashboardData,
            });
        }
        catch (error) {
            next(error);
        }
    };

    async getPendingCounts(req, res, next) {
        try {
            const counts = await adminDashboardService.getPendingCounts();
            res.status(200).json({
                success: true,
                message: 'Lấy số lượng hồ sơ chờ xử lý thành công',
                data: counts,
            });
        }
        catch (error) {
            next(error);
        }
    };
}

module.exports = new AdminDashboardController();