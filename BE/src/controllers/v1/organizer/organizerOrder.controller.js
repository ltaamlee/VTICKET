const asyncHandler = require("../../../utils/asyncHandler");
const sendResponse = require("../../../utils/sendResponse");
const organizerOrderService = require("../../../services/organizer/organizerOrder.service");

class OrganizerOrderController {
    getOrders = asyncHandler(async (req, res) => {
        const result = await organizerOrderService.listOrders({
            organizerId: req.user.id,
            page: req.query.page,
            pageSize: req.query.pageSize,
            keyword: req.query.keyword,
            orderStatus: req.query.orderStatus || req.query.status,
            paymentStatus: req.query.paymentStatus,
            fromDate: req.query.fromDate,
            toDate: req.query.toDate,
            eventId: req.query.eventId,
        });

        return sendResponse(res, 200, "Lấy danh sách đơn hàng thành công", result);
    });

    getOrderDetail = asyncHandler(async (req, res) => {
        const result = await organizerOrderService.getOrderDetail({
            organizerId: req.user.id,
            orderId: req.params.id,
        });

        return sendResponse(res, 200, "Lấy chi tiết đơn hàng thành công", result);
    });
}

module.exports = new OrganizerOrderController();