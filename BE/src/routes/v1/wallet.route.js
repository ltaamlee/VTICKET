const express = require("express");
const { authenticate, authorize } = require("../../middlewares/auth.middleware");
const controller = require("../../controllers/v1/wallet/wallet.controller");
const bankAccountController = require("../../controllers/v1/wallet/bankAccount.controller");

const router = express.Router();

// Dùng chung cho mọi vai trò đã đăng nhập (USER / ORGANIZER / ADMIN):
// mỗi tài khoản có một ví riêng.
router.use(authenticate);

router.get("/", controller.overview);
// Chỉ khách hàng (USER) nạp tiền vào ví; ORGANIZER/ADMIN chỉ có thể rút tiền.
router.post("/topups", authorize("USER"), controller.createTopup);
router.get("/topups/:reference", authorize("USER"), controller.getTopup);
router.post("/topups/:reference/sync", authorize("USER"), controller.syncTopup);
router.get("/withdrawals", controller.withdrawals);
router.get("/withdrawals/:id", controller.withdrawalDetail);
router.post("/withdrawals", controller.createWithdrawal);
router.post("/withdrawals/:id/cancel", controller.cancelWithdrawal);
router.get("/withdraw-policy", controller.withdrawPolicy);

// Tài khoản ngân hàng nhận tiền (mỗi người dùng chỉ quản lý tài khoản của mình)
router.get("/bank-accounts", bankAccountController.list);
router.post("/bank-accounts", bankAccountController.create);
router.put("/bank-accounts/:id", bankAccountController.update);
router.post("/bank-accounts/:id/default", bankAccountController.setDefault);
router.delete("/bank-accounts/:id", bankAccountController.remove);

module.exports = router;
