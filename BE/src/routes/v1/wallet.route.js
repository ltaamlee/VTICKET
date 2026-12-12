const express = require("express");
const { authenticate } = require("../../middlewares/auth.middleware");
const controller = require("../../controllers/v1/wallet/wallet.controller");

const router = express.Router();

// Dùng chung cho mọi vai trò đã đăng nhập (USER / ORGANIZER / ADMIN):
// mỗi tài khoản có một ví riêng.
router.use(authenticate);

router.get("/", controller.overview);
router.post("/topups", controller.createTopup);
router.post("/topups/payos", controller.createTopupPayos);
router.get("/topups/:reference", controller.getTopup);
router.post("/topups/:reference/sync", controller.syncTopup);
router.post("/topups/:reference/payos/sync", controller.syncTopupPayos);
router.get("/withdrawals", controller.withdrawals);
router.post("/withdrawals", controller.createWithdrawal);
router.post("/withdrawals/:id/cancel", controller.cancelWithdrawal);

module.exports = router;
