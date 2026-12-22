const asyncHandler = require("../../../utils/asyncHandler");
const sendResponse = require("../../../utils/sendResponse");
const orderService = require("../../../services/user/order.service");

class OrderController {
    constructor(service = orderService) {
        this.orderService = service;
    }

    startBooking = asyncHandler(async (req, res) => {
        const result = await orderService.startBooking({ userId: req.user.id, eventId: req.body.eventId });
        return sendResponse(res, 201, "Đã bắt đầu lượt mua vé", result);
    });

    cancelOrder = asyncHandler(async (req, res) => {
        const result = await orderService.cancelOrder({ userId: req.user.id, orderId: req.params.id });
        return sendResponse(res, 200, "Đã cập nhật trạng thái đơn hàng", result);
    });
    createOrder = asyncHandler(async (req, res) => {
        const result = await orderService.createOrder({ ...req.body, userId: req.user.id });
        return sendResponse(res, 201, result.status === "PAID" ? "Đặt vé miễn phí thành công" : "Đã giữ vé đến khi lượt mua hết hạn", result);
    });

    getOrder = asyncHandler(async (req, res) => {
        const result = await orderService.getOrder({
            userId: req.user.id,
            orderId: req.params.id,
            sync: req.query.sync === "1" || req.query.sync === "true",
        });
        return sendResponse(res, 200, "Lấy thông tin đơn hàng thành công", result);
    });

    listOrders = asyncHandler(async (req, res) => {
        const result = await orderService.listOrders({ userId: req.user.id, page: req.query.page, pageSize: req.query.pageSize });
        return sendResponse(res, 200, "Lấy danh sách đơn hàng thành công", result);
    });

    checkout = asyncHandler(async (req, res) => {
        const result = await orderService.checkout({ userId: req.user.id, orderId: req.params.id });
        return sendResponse(res, 200, "Khởi tạo thanh toán SePay thành công", result);
    });

    payWithWallet = asyncHandler(async (req, res) => {
        const result = await orderService.payWithWallet({ userId: req.user.id, orderId: req.params.id });
        return sendResponse(res, 200, "Thanh toán bằng ví thành công", result);
    });

    payosCheckout = asyncHandler(async (req, res) => {
        const payosService = require("../../services/payment/payos.service");
        const result = await payosService.createPayosCheckout({ userId: req.user.id, orderId: req.params.id });
        return sendResponse(res, 200, "Tạo link thanh toán PayOS thành công", result);
    });

    payosSync = asyncHandler(async (req, res) => {
        const payosService = require("../../services/payment/payos.service");
        const result = await payosService.syncPayosOrder({ userId: req.user.id, orderId: req.params.id });
        return sendResponse(res, 200, "Đối soát PayOS", result);
    });

}

const instance = new OrderController();
Object.assign(instance, {
    create: instance.createOrder,
    list: instance.listOrders,
    get: instance.getOrder,
    cancel: instance.cancelOrder,
});

module.exports = instance;