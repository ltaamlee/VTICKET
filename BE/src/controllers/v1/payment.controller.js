const asyncHandler = require("../../utils/asyncHandler");
const paymentService = require("../../services/payment/payment.service");

exports.sepayIpn = asyncHandler(async (req, res) => {
    await paymentService.handleIpn(req.body, req.get("X-Secret-Key"));
    return res.status(200).json({ success: true });
});

exports.payosWebhook = asyncHandler(async (req, res) => {
    const payosService = require("../../services/payment/payos.service");
    const result = await payosService.handlePayosWebhook(req.body);
    return res.status(200).json(result);
});