const express = require("express");
const router = express.Router();

const {
    authenticate,
    authorize,
} = require("../../middlewares/auth.middleware");

const organizerRequestController = require("../../controllers/v1/organizer/organizerRequest.controller");
const organizerEventController = require("../../controllers/v1/organizer/organizerEvent.controller");
const organizerCategoryController = require("../../controllers/v1/organizer/organizerCategory.controller");
const organizerSeatMapController = require("../../controllers/v1/organizer/organizerSeatMap.controller");
const organizerZoneController = require("../../controllers/v1/organizer/organizerZone.controller");
const organizerTicketController = require("../../controllers/v1/organizer/organizerTicket.controller");
const organizerDashboardController = require("../../controllers/v1/organizer/organizerDashboard.controller");
const organizerEventSessionController = require("../../controllers/v1/organizer/organizerEventSession.controller");
const organizerResaleController = require("../../controllers/v1/organizer/organizerResale.controller");
const organizerOrderController = require("../../controllers/v1/organizer/organizerOrder.controller");
const revenueController = require("../../controllers/v1/revenue/revenue.controller");
const reportController = require("../../controllers/v1/report/report.controller");

// ==========================================
// 1. NHÓM ĐĂNG KÝ LÀM BAN TỔ CHỨC (Cần đăng nhập)
// ==========================================
router.post("/register", authenticate, organizerRequestController.createRequest);
router.post("/requests", authenticate, organizerRequestController.createRequest);
router.get("/my-request", authenticate, organizerRequestController.getMyRequest);
router.put("/my-request/:id", authenticate, organizerRequestController.updateMyRequest);
router.delete("/my-request/:id", authenticate, organizerRequestController.cancelMyRequest);

router.use(authenticate);
router.use(authorize("ORGANIZER"));
router.get("/categories", organizerCategoryController.getCategories);
router.get("/dashboard", organizerDashboardController.getDashboardData);
// Doanh thu - điểm vào chính (giữ alias /dashboard/revenue cho link cũ).
router.get("/revenue", revenueController.getOrganizerReport);
router.get("/dashboard/revenue", revenueController.getOrganizerReport);
// Xuất báo cáo doanh thu ra file Excel/CSV (?format=xlsx|csv)
router.get("/revenue/export", reportController.exportOrganizerReport);

// Orders (chỉ các đơn có vé thuộc sự kiện của organizer hiện tại)
router.get("/orders", organizerOrderController.getOrders);
router.get("/orders/:id", organizerOrderController.getOrderDetail);

// Resale (chỉ các tin thuộc sự kiện của organizer hiện tại)
router.get("/resales/filters", organizerResaleController.getFilters);
router.get("/resales/overview", organizerResaleController.getOverview);
router.get("/resales", organizerResaleController.listResaleListings);
router.get("/resales/:id", organizerResaleController.getResaleListingDetail);

// Event
router.get("/events", organizerEventController.getEvents);
router.get("/events/stats", organizerEventController.getEventStats);
router.get("/events/:id", organizerEventController.getEventDetail);
router.post("/events", organizerEventController.createEvent);
router.put("/events/:id", organizerEventController.updateEvent);
router.put("/events/:id/ticket-tiers", organizerEventController.syncTicketTiers);
router.patch("/events/:id/resale", organizerEventController.updateResaleConfig);
router.delete("/events/:id", organizerEventController.deleteEvent);
router.patch("/events/:id/submit", organizerEventController.submitEvent);

// Event Sessions
router.get( "/events/:eventId/sessions", organizerEventSessionController.getSessions );
router.get( "/events/:eventId/sessions/:sessionId", organizerEventSessionController.getSessionDetail );
router.post( "/events/:eventId/sessions", organizerEventSessionController.createSession );
router.patch( "/events/:eventId/sessions/:sessionId", organizerEventSessionController.updateSession );
router.delete( "/events/:eventId/sessions/:sessionId", organizerEventSessionController.deleteSession );
router.post( "/events/:eventId/sessions/check-conflict", organizerEventSessionController.checkTimeConflict );

// Tickets
router.get( "/events/:eventId/ticket-types", organizerTicketController.getTicketTypes );
router.get( "/events/:eventId/ticket-stats", organizerTicketController.getEventTicketStats );
router.get( "/events/:eventId/tickets", organizerTicketController.getEventTickets );
router.post("/events/:eventId/check-in", organizerTicketController.checkInQr);
router.get("/tickets/:id", organizerTicketController.getTicketDetail);
router.post("/tickets/:id/check-in", organizerTicketController.checkInTicket);

// Seat Map
router.get("/seat-maps", organizerSeatMapController.getSeatMaps);
router.get("/seat-maps/:id", organizerSeatMapController.getSeatMapDetail);
router.post("/seat-maps", organizerSeatMapController.createSeatMap);
router.put("/seat-maps/:id", organizerSeatMapController.updateSeatMap);
router.post("/seat-maps/:id/duplicate", organizerSeatMapController.duplicateSeatMap);
router.delete("/seat-maps/:id", organizerSeatMapController.deleteSeatMap);

// Zone
router.get("/seat-maps/:seatMapId/zones", organizerZoneController.getZones);
router.post("/seat-maps/:seatMapId/zones", organizerZoneController.createZone);
router.get("/zones/:id", organizerZoneController.getZoneDetail);
router.put("/zones/:id", organizerZoneController.updateZone);
router.delete("/zones/:id", organizerZoneController.deleteZone);

module.exports = router;