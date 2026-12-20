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

    async getRecentActivities(req, res, next) {
        try {
            const activities = await adminDashboardService.getRecentActivities({
                limit: req.query.limit,
            });
            res.status(200).json({
                success: true,
                message: 'Lấy hoạt động gần đây thành công',
                data: activities,
            });
        }
        catch (error) {
            next(error);
        }
    };

    async getSystemAlerts(req, res, next) {
        try {
            const alerts = await adminDashboardService.getSystemAlerts();
            res.status(200).json({
                success: true,
                message: 'Lấy cảnh báo hệ thống thành công',
                data: alerts,
            });
        }
        catch (error) {
            next(error);
        }
    };
}

module.exports = new AdminDashboardController();