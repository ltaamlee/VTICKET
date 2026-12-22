const {
    BadRequestException,
    NotFoundException,
} = require("../../exceptions");
const prisma = require("../../config/prisma");

const { createAssertId } = require("../../utils/objectId");
const assertId = createAssertId(BadRequestException);
const { buildDateRangeFilter } = require("../../utils/dateRange");
const { RESALE_STATUSES } = require("../../shared/constants");

const { toNumber } = require("../../utils/number");

function buildWhere(organizerId, query) {
    const where = {
        ticket: {
            event: {
                organizerId,
            },
        },
    };

    if (query.status && RESALE_STATUSES.includes(query.status)) {
        where.status = query.status;
    }
    if (query.eventId) {
        assertId(query.eventId, "ID sự kiện");
        where.ticket.eventId = query.eventId;
    }
    if (query.ticketTypeId) {
        assertId(query.ticketTypeId, "ID loại vé");
        where.ticket.ticketTypeId = query.ticketTypeId;
    }
    if (query.keyword) {
        const search = { contains: query.keyword, mode: "insensitive" };
        where.OR = [
            { ticket: { ticketCode: search } },
            { ticket: { event: { name: search } } },
            { seller: { username: search } },
            { seller: { email: search } },
            { seller: { profile: { fullName: search } } },
        ];
    }

    const min = toNumber(query.minPrice);
    const max = toNumber(query.maxPrice);
    if (min !== null || max !== null) {
        where.price = {
            ...(min !== null ? { gte: min } : {}),
            ...(max !== null ? { lte: max } : {}),
        };
    }

    Object.assign(where, buildDateRangeFilter(query.fromDate, query.toDate));

    return where;
}

function getOrderBy(sortBy, sortOrder) {
    const direction = sortOrder === "asc" ? "asc" : "desc";
    if (sortBy === "price") return [{ price: direction }, { createdAt: "desc" }];
    if (sortBy === "status") return [{ status: direction }, { createdAt: "desc" }];
    return { createdAt: direction };
}

const listingInclude = {
    ticket: {
        select: {
            id: true,
            ticketCode: true,
            status: true,
            event: {
                select: {
                    id: true,
                    name: true,
                    location: true,
                    startAt: true,
                    endAt: true,
                },
            },
            ticketType: {
                select: {
                    id: true,
                    name: true,
                    price: true,
                },
            },
            seat: {
                select: {
                    id: true,
                    rowLabel: true,
                    seatNumber: true,
                    zone: { select: { id: true, name: true } },
                },
            },
        },
    },
    seller: {
        select: {
            id: true,
            username: true,
            email: true,
            profile: { select: { fullName: true } },
        },
    },
    buyer: {
        select: {
            id: true,
            username: true,
            email: true,
            profile: { select: { fullName: true } },
        },
    },
    order: {
        select: {
            id: true,
            orderCode: true,
            status: true,
            totalAmount: true,
            transactionRef: true,
            paidAt: true,
            createdAt: true,
        },
    },
};

class OrganizerResaleService {
    async getResaleFilters(organizerId) {
        const events = await prisma.event.findMany({
            where: { organizerId, status: "APPROVED" },
            select: { id: true, name: true },
            orderBy: { name: "asc" },
        });

        const eventIds = events.map((event) => event.id);
        const [ticketTypes, zones] = await Promise.all([
            prisma.ticketType.findMany({
                where: { eventId: { in: eventIds } },
                select: { id: true, name: true, eventId: true },
                orderBy: { name: "asc" },
            }),
            prisma.zone.findMany({
                where: {
                    seatMap: {
                        events: { some: { id: { in: eventIds } } },
                    },
                },
                select: {
                    id: true,
                    name: true,
                    seatMap: { select: { events: { select: { id: true } } } },
                },
                orderBy: { name: "asc" },
            }),
        ]);

        return {
            events,
            ticketTypes,
            zones: zones.map((zone) => ({
                id: zone.id,
                name: zone.name,
                eventIds: (zone.seatMap?.events || []).map((event) => event.id),
            })),
        };
    }

    async getResaleOverview(organizerId) {
        const where = { ticket: { event: { organizerId } } };
        const [statusGroups, soldOrders] = await Promise.all([
            prisma.reSale.groupBy({
                by: ["status"],
                where,
                _count: { _all: true },
            }),
            prisma.resaleOrder.aggregate({
                where: {
                    status: "PAID",
                    resale: where,
                },
                _sum: { totalAmount: true },
                _count: { _all: true },
            }),
        ]);

        const counts = Object.fromEntries(
            statusGroups.map((item) => [item.status, item._count._all])
        );

        return {
            total: statusGroups.reduce((sum, item) => sum + item._count._all, 0),
            available: counts.AVAILABLE || 0,
            reserved: counts.RESERVED || 0,
            sold: counts.SOLD || 0,
            cancelled: counts.CANCELLED || 0,
            expired: counts.EXPIRED || 0,
            successfulTransactions: soldOrders._count._all || 0,
            successfulRevenue: soldOrders._sum.totalAmount || 0,
        };
    }

    async getResales(organizerId, query) {
        const currentPage = Math.max(1, Math.floor(Number(query.page) || 1));
        const pageSize = Math.min(
            100,
            Math.max(1, Math.floor(Number(query.pageSize) || 10))
        );
        const where = buildWhere(organizerId, query);
        const orderBy = getOrderBy(query.sortBy, query.sortOrder);

        const [listings, total] = await Promise.all([
            prisma.reSale.findMany({
                where,
                skip: (currentPage - 1) * pageSize,
                take: pageSize,
                orderBy,
                include: listingInclude,
            }),
            prisma.reSale.count({ where }),
        ]);

        const decorated = listings.map((listing) => {
            const basePrice = Number(listing.ticket?.ticketType?.price || 0);
            const resalePrice = Number(listing.price || 0);
            return {
                ...listing,
                originalPrice: basePrice,
                priceMultiplier: basePrice > 0 ? resalePrice / basePrice : null,
            };
        });

        return {
            listings: decorated,
            pagination: {
                currentPage,
                pageSize,
                total,
                totalPages: Math.ceil(total / pageSize),
            },
        };
    }

    async getResaleDetail(organizerId, id) {
        assertId(id, "ID tin đăng");
        const listing = await prisma.reSale.findFirst({
            where: {
                id,
                ticket: { event: { organizerId } },
            },
            include: listingInclude,
        });
        if (!listing) throw new NotFoundException("Không tìm thấy tin bán lại");

        const basePrice = Number(listing.ticket?.ticketType?.price || 0);
        const resalePrice = Number(listing.price || 0);
        return {
            ...listing,
            originalPrice: basePrice,
            priceMultiplier: basePrice > 0 ? resalePrice / basePrice : null,
        };
    }
}

module.exports = new OrganizerResaleService();
