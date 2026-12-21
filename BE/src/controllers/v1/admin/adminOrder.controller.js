const asyncHandler = require("../../../utils/asyncHandler");
const sendResponse = require("../../../utils/sendResponse");
const adminOrderService = require("../../../services/admin/adminOrder.service");

class AdminOrderController {
    getOrders = asyncHandler(async (req, res) => {
        const result = await adminOrderService.getOrders({
            page: req.query.page,
            pageSize: req.query.pageSize,
            keyword: req.query.keyword,
            orderStatus: req.query.orderStatus || req.query.status,
            paymentStatus: req.query.paymentStatus,
            fromDate: req.query.fromDate,
            toDate: req.query.toDate,
            eventId: req.query.eventId,
            organizerId: req.query.organizerId,
        });
        return sendResponse(res, 200, "Lấy danh sách đơn hàng thành công", result);
    });

    getOrderDetail = asyncHandler(async (req, res) => {
        const result = await adminOrderService.getOrderDetail({ orderId: req.params.id });
        return sendResponse(res, 200, "Lấy chi tiết đơn hàng thành công", result);
    });
}

module.exports = new AdminOrderController();
