const express = require("express");
const router = express.Router();

const {
  authenticate,
  authorize,
} = require("../../middlewares/auth.middleware");

const adminDashboardController = require("../../controllers/v1/admin/adminDashboard.controller");
const adminUserController = require("../../controllers/v1/admin/adminUser.controller");
const adminCategoryController = require("../../controllers/v1/admin/adminCategory.controller");
const adminEventController = require("../../controllers/v1/admin/adminEvent.controller");
const adminSystemController = require("../../controllers/v1/admin/adminSystem.controller")
const adminOrganizerRequestController = require("../../controllers/v1/admin/adminOrganizerRequest.controller");
const adminForumController = require("../../controllers/v1/admin/adminForum.controller");
const adminWithdrawController = require("../../controllers/v1/admin/adminWithdraw.controller");
const adminSupportController = require("../../controllers/v1/admin/adminSupport.controller");
const adminResaleController = require("../../controllers/v1/admin/adminResale.controller");
const adminOrderController = require("../../controllers/v1/admin/adminOrder.controller");
const revenueController = require("../../controllers/v1/revenue/revenue.controller");
const reportController = require("../../controllers/v1/report/report.controller");

router.use(authenticate);
router.use(authorize("ADMIN"));

// Quản lý sàn resale
router.get("/resales/overview", adminResaleController.getOverview);
router.get("/resales/filters", adminResaleController.getFilters);
router.get("/resales", adminResaleController.listResaleListings);
router.get("/resales/:id", adminResaleController.getResaleListingDetail);
router.get("/resales/:id/history", adminResaleController.getResaleListingHistory);
router.patch("/resales/:id/hide", adminResaleController.hideResaleListing);
router.patch("/resales/:id/restore", adminResaleController.restoreResaleListing);

router.get("/dashboard", adminDashboardController.getDashboardData);
router.get("/dashboard/activities", adminDashboardController.getRecentActivities);
router.get("/dashboard/alerts", adminDashboardController.getSystemAlerts);
router.get("/pending-counts", adminDashboardController.getPendingCounts);

// Quản lý đơn hàng
router.get("/orders", adminOrderController.getOrders);
router.get("/orders/:id", adminOrderController.getOrderDetail);

// Doanh thu (chỉ đọc: doanh số vé, phí nền tảng, hoàn trả, đối soát, kỳ đối soát)
router.get("/revenue", revenueController.getAdminReport);
// Xuất báo cáo doanh thu ra file Excel/CSV (?format=xlsx|csv)
router.get("/revenue/export", reportController.exportAdminReport);

// Users
router.get("/users", adminUserController.getUsers)
router.get("/user-stats", adminUserController.getUserStats);
router.get("/users/lookup", adminUserController.findByEmail);
router.get("/users/:id", adminUserController.getUserDetail);
router.put("/users/:id", adminUserController.updateUser);
router.delete("/users/:id", adminUserController.deleteUser);

// Categories
router.get("/categories", adminCategoryController.getCategories);
router.get("/categories/:id", adminCategoryController.getCategoryDetail)
router.post("/categories", adminCategoryController.createCategory)
router.put("/categories/:id", adminCategoryController.updateCategory)
router.delete("/categories/:id", adminCategoryController.deleteCategory)

// Events
// Event Management
router.get("/events/stats", adminEventController.getEventStats);
router.get("/events", adminEventController.getEvents);
router.get("/events/:id", adminEventController.getEventDetail);

router.patch("/events/:id/approve", adminEventController.approveEvent);
router.patch("/events/:id/reject", adminEventController.rejectEvent);
router.patch("/events/:id/suspend", adminEventController.suspendEvent);
router.patch("/events/:id/restore", adminEventController.restoreEvent);
router.patch("/events/:id/cancel", adminEventController.cancelEvent);

// Sơ đồ ghế (Admin xem để duyệt sự kiện)
router.get("/seat-maps/:id", adminEventController.getSeatMapDetail);

//System
router.get("/settings", adminSystemController.getSettings);
router.get("/settings/:key", adminSystemController.getSetting);
router.put("/settings/:key", adminSystemController.updateSetting);

// Quản lý đơn đăng ký Ban Tổ Chức
router.get("/organizer-requests/stats", adminOrganizerRequestController.getStats);
router.get("/organizer-requests", adminOrganizerRequestController.getRequests);
router.get("/organizer-requests/:id", adminOrganizerRequestController.getRequestDetail);
router.put("/organizer-requests/:id/approve", adminOrganizerRequestController.approveRequest);
router.put("/organizer-requests/:id/reject", adminOrganizerRequestController.rejectRequest);

// Quản lý diễn đàn (Forum Moderation)
router.get("/forum/stats", adminForumController.getForumStats);
router.get("/forum/posts", adminForumController.getPosts);
router.get("/forum/posts/:id", adminForumController.getPostDetail);
router.patch("/forum/posts/:id/status", adminForumController.updatePostStatus);
router.get("/forum/comments", adminForumController.getComments);
router.patch("/forum/comments/:id/status", adminForumController.updateCommentStatus);

// Quản lý ví hệ thống & yêu cầu rút tiền (duyệt yêu cầu của Organizer / đối soát)
router.get("/wallet", adminWithdrawController.summary);
router.get("/withdrawals", adminWithdrawController.list);
router.get("/withdrawals/:id", adminWithdrawController.detail);
router.post("/withdrawals/:id/approve", adminWithdrawController.approve);
router.post("/withdrawals/:id/reject", adminWithdrawController.reject);
router.post("/withdrawals/:id/reconcile", adminWithdrawController.reconcile);
router.get("/topups", adminWithdrawController.listTopups);
router.get("/wallet/transactions", adminWithdrawController.transactions);

// Hỗ trợ khách hàng qua email
router.get("/support/stats", adminSupportController.stats);
router.get("/support/emails", adminSupportController.list);
router.get("/support/emails/:id", adminSupportController.detail);
router.post("/support/emails", adminSupportController.send);

// Hộp thư đến: yêu cầu hỗ trợ do người dùng gửi (form CSKH / chatbot)
router.get("/support/tickets", adminSupportController.tickets);
router.get("/support/tickets/:id", adminSupportController.ticketDetail);
router.patch("/support/tickets/:id/status", adminSupportController.updateTicket);
router.patch("/support/tickets/:id/read", adminSupportController.markTicketRead);
router.patch("/support/tickets/:id/star", adminSupportController.starTicket);
router.patch("/support/tickets/:id/delete", adminSupportController.deleteTicket);
router.patch("/support/tickets/:id/restore", adminSupportController.restoreTicket);
router.post("/support/tickets/:id/reply", adminSupportController.replyTicket);

module.exports = router;