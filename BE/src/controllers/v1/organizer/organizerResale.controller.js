const asyncHandler = require("../../../utils/asyncHandler");
const sendResponse = require("../../../utils/sendResponse");
const organizerResaleService = require("../../../services/organizer/organizerResale.service");

class OrganizerResaleController {
    constructor(service = organizerResaleService) {
        this.service = service;
    }

    getResaleFilters = asyncHandler(async (req, res) => {
        const result = await this.service.getResaleFilters(req.user.id);
        return sendResponse(res, 200, "Lấy bộ lọc resale thành công", result);
    });

    getResaleOverview = asyncHandler(async (req, res) => {
        const result = await this.service.getResaleOverview(req.user.id);
        return sendResponse(res, 200, "Lấy thống kê resale thành công", result);
    });

    getResales = asyncHandler(async (req, res) => {
        const result = await this.service.getResales(req.user.id, {
            page: req.query.page,
            pageSize: req.query.pageSize,
            status: req.query.status,
            keyword: req.query.keyword,
            eventId: req.query.eventId,
            ticketTypeId: req.query.ticketTypeId,
            minPrice: req.query.minPrice,
            maxPrice: req.query.maxPrice,
            fromDate: req.query.fromDate,
            toDate: req.query.toDate,
            sortBy: req.query.sortBy,
            sortOrder: req.query.sortOrder,
        });
        return sendResponse(res, 200, "Lấy danh sách tin bán lại thành công", result);
    });

    getResaleListingDetail = asyncHandler(async (req, res) => {
        const result = await this.service.getResaleDetail(req.user.id, req.params.id);
        return sendResponse(res, 200, "Lấy chi tiết tin bán lại thành công", result);
    });
}

const instance = new OrganizerResaleController();
Object.assign(instance, {
    filters: instance.getResaleFilters,
    overview: instance.getResaleOverview,
    list: instance.getResales,
    detail: instance.getResaleListingDetail,
    getFilters: instance.getResaleFilters,
    getOverview: instance.getResaleOverview,
    listResaleListings: instance.getResales,
    getResaleListingDetail: instance.getResaleListingDetail,
});

module.exports = instance;