const asyncHandler = require("../../../utils/asyncHandler");
const sendResponse = require("../../../utils/sendResponse");
const adminResaleService = require("../../../services/admin/adminResale.service");

class AdminResaleController {
    constructor(service = adminResaleService) {
        this.service = service;
    }

    getResaleFilters = asyncHandler(async (req, res) => {
        const result = await this.service.getResaleFilters();
        return sendResponse(res, 200, "Lấy bộ lọc resale thành công", result);
    });

    getResaleOverview = asyncHandler(async (req, res) => {
        const result = await this.service.getResaleOverview();
        return sendResponse(res, 200, "Lấy thống kê resale thành công", result);
    });

    getResales = asyncHandler(async (req, res) => {
        const result = await this.service.getResales({
            page: req.query.page,
            pageSize: req.query.pageSize,
            status: req.query.status,
            keyword: req.query.keyword,
            eventId: req.query.eventId,
            ticketTypeId: req.query.ticketTypeId,
            zoneId: req.query.zoneId,
            minPrice: req.query.minPrice,
            maxPrice: req.query.maxPrice,
            fromDate: req.query.fromDate,
            toDate: req.query.toDate,
            sortBy: req.query.sortBy,
            sortOrder: req.query.sortOrder,
        });
        return sendResponse(res, 200, "Lấy danh sách tin bán lại thành công", result);
    });

    getResaleDetail = asyncHandler(async (req, res) => {
        const result = await this.service.getResaleDetail(req.params.id);
        return sendResponse(res, 200, "Lấy chi tiết tin bán lại thành công", result);
    });

    getResaleHistory = asyncHandler(async (req, res) => {
        const result = await this.service.getResaleHistory(req.params.id);
        return sendResponse(res, 200, "Lấy lịch sử xử lý tin bán lại thành công", result);
    });

    hideResale = asyncHandler(async (req, res) => {
        const result = await this.service.hideResale(req.params.id, req.body || {});
        return sendResponse(res, 200, "Đã ẩn tin bán lại", result);
    });

    restoreResale = asyncHandler(async (req, res) => {
        const result = await this.service.restoreResale(req.params.id, req.body || {});
        return sendResponse(res, 200, "Đã khôi phục tin bán lại", result);
    });
}

const instance = new AdminResaleController();
Object.assign(instance, {
    getOverview: instance.getResaleOverview,
    getFilters: instance.getResaleFilters,
    list: instance.getResales,
    detail: instance.getResaleDetail,
    filters: instance.getResaleFilters,
    overview: instance.getResaleOverview,
    listResaleListings: instance.getResales,
    getResaleListingDetail: instance.getResaleDetail,
    getResaleListingHistory: instance.getResaleHistory,
    hideResaleListing: instance.hideResale,
    restoreResaleListing: instance.restoreResale,
});

module.exports = instance;
