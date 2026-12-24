const {
    BadRequestException,
    ConflictException,
    NotFoundException,
} = require("../../exceptions");
const { getResaleSetting, computeMaxResalePrice } = require("../../shared/resalePolicy");
const prisma = require("../../config/prisma");
const notificationService = require("../notification/notification.service");

const { createAssertId } = require("../../utils/objectId");
const { buildDateRangeFilter } = require("../../utils/dateRange");
const assertId = createAssertId(BadRequestException);
const { RESALE_STATUSES } = require("../../shared/constants");
const { resolvePageSize } = require("../../shared/pageSize");

function isEventEnded(listing) {
    const now = new Date();
    const endAt =
        listing?.ticket?.event?.endAt ||
        listing?.ticket?.ticketType?.session?.endAt;
    return Boolean(endAt && new Date(endAt) <= now);
}

const { toNumber } = require("../../utils/number");

function buildWhere({
    status,
    keyword,
    eventId,
    ticketTypeId,
    zoneId,
    minPrice,
    maxPrice,
    fromDate,
    toDate,
}) {
    const where = {};

    if (status && RESALE_STATUSES.includes(status)) {
        where.status = status;
    }

    if (eventId) {
        assertId(eventId, "ID sự kiện");
        where.ticket = { ...(where.ticket || {}), eventId };
    }

    if (ticketTypeId) {
        assertId(ticketTypeId, "ID loại vé");
        where.ticket = { ...(where.ticket || {}), ticketTypeId };
    }

    if (zoneId) {
        assertId(zoneId, "ID khu vực");
        where.ticket = {
            ...(where.ticket || {}),
            ticketType: { zoneId },
        };
    }

    if (keyword) {
        const search = {
            contains: keyword,
            mode: "insensitive",
        };
        where.OR = [
            { ticket: { ticketCode: search } },
            { ticket: { event: { name: search } } },
            { seller: { username: search } },
            { seller: { email: search } },
            { seller: { profile: { fullName: search } } },
        ];
    }

    const min = toNumber(minPrice);
    const max = toNumber(maxPrice);
    if (min !== null || max !== null) {
        where.price = {
            ...(min !== null ? { gte: min } : {}),
            ...(max !== null ? { lte: max } : {}),
        };
    }

    Object.assign(where, buildDateRangeFilter(fromDate, toDate));

    return where;
}

function getOrderBy(sortBy, sortOrder) {
    const direction = sortOrder === "asc" ? "asc" : "desc";

    if (sortBy === "price") return [{ price: direction }, { createdAt: "desc" }];
    if (sortBy === "status") return [{ status: direction }, { createdAt: "desc" }];
    if (sortBy === "createdAt") return { createdAt: direction };
    return { createdAt: "desc" };
}

const adminTicketDetails = {
    select: {
        id: true,
        ticketCode: true,
        status: true,
        event: {
            select: {
                id: true,
                name: true,
                slug: true,
                thumbnailUrl: true,
                location: true,
                startAt: true,
                endAt: true,
                status: true,
                category: { select: { id: true, name: true } },
                organizer: {
                    select: {
                        id: true,
                        username: true,
                        email: true,
                        organizerProfile: {
                            select: { organizationName: true },
                        },
                    },
                },
            },
        },
        ticketType: {
            select: {
                id: true,
                name: true,
                price: true,
                session: {
                    select: { id: true, startAt: true, endAt: true },
                },
                zone: {
                    select: { id: true, name: true, code: true },
                },
            },
        },
        seat: {
            select: {
                id: true,
                rowLabel: true,
                seatNumber: true,
                zone: { select: { id: true, name: true, code: true } },
            },
        },
    },
};

const adminSellerDetails = {
    select: {
        id: true,
        username: true,
        email: true,
        status: true,
        isVerified: true,
        createdAt: true,
        role: { select: { roleName: true } },
        profile: { select: { fullName: true, phone: true, avatar: true } },
    },
};

const adminBuyerDetails = {
    select: {
        id: true,
        username: true,
        email: true,
        profile: { select: { fullName: true } },
    },
};

class AdminResaleService {
    async getResaleFilters() {
        const [events, ticketTypes, zones] = await Promise.all([
            prisma.event.findMany({
                where: { status: "APPROVED" },
                select: { id: true, name: true },
                orderBy: { name: "asc" },
            }),
            prisma.ticketType.findMany({
                select: {
                    id: true,
                    name: true,
                    eventId: true,
                    zoneId: true,
                },
                orderBy: { name: "asc" },
            }),
            prisma.zone.findMany({
                select: {
                    id: true,
                    name: true,
                    seatMap: {
                        select: { events: { select: { id: true } } },
                    },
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

    async getResaleOverview() {
        const now = new Date();
        const [statusGroups, availableActive, soldOrders, setting] = await Promise.all([
            prisma.reSale.groupBy({
                by: ["status"],
                _count: { _all: true },
            }),
            // Chỉ tính "đang bán" nếu sự kiện/suất diễn chưa kết thúc.
            prisma.reSale.count({
                where: {
                    status: "AVAILABLE",
                    ticket: { event: { endAt: { gt: now } } },
                },
            }),
            prisma.resaleOrder.aggregate({
                where: { status: "PAID" },
                _sum: { totalAmount: true },
                _count: { _all: true },
            }),
            getResaleSetting(),
        ]);

        const counts = Object.fromEntries(
            statusGroups.map((item) => [item.status, item._count._all])
        );
        const total = statusGroups.reduce(
            (sum, item) => sum + item._count._all,
            0
        );
        const expiredByEvent = Math.max(0, (counts.AVAILABLE || 0) - availableActive);

        return {
            total,
            available: availableActive,
            reserved: counts.RESERVED || 0,
            sold: counts.SOLD || 0,
            cancelled: counts.CANCELLED || 0,
            expired: (counts.EXPIRED || 0) + expiredByEvent,
            expiredByEvent,
            successfulTransactions: soldOrders._count._all || 0,
            successfulRevenue: soldOrders._sum.totalAmount || 0,
            setting,
        };
    }

    async getResales(query) {
        const currentPage = Math.max(1, Math.floor(Number(query.page) || 1));
        const pageSize = await resolvePageSize(query.pageSize);
        const where = buildWhere(query);
        const orderBy = getOrderBy(query.sortBy, query.sortOrder);

        const [listings, total] = await Promise.all([
            prisma.reSale.findMany({
                where,
                skip: (currentPage - 1) * pageSize,
                take: pageSize,
                orderBy,
                include: {
                    ticket: adminTicketDetails,
                    seller: adminSellerDetails,
                    buyer: adminBuyerDetails,
                    order: {
                        select: {
                            id: true,
                            orderCode: true,
                            status: true,
                            totalAmount: true,
                            platformFee: true,
                            sellerAmount: true,
                            paidAt: true,
                            createdAt: true,
                            transactionRef: true,
                        },
                    },
                },
            }),
            prisma.reSale.count({ where }),
        ]);

        const setting = await getResaleSetting();
        const decorated = listings.map((listing) => {
            const basePrice = Number(listing.ticket?.ticketType?.price || 0);
            const resalePrice = Number(listing.price || 0);
            const maxResalePrice = computeMaxResalePrice({
                ticketTypePrice: basePrice,
                eventMaxPrice: listing.ticket?.event?.maxResalePrice,
                setting,
            });

            return {
                ...listing,
                eventEnded: isEventEnded(listing),
                originalPrice: basePrice,
                priceMultiplier: basePrice > 0 ? resalePrice / basePrice : null,
                maxResalePrice,
                priceRatio: maxResalePrice > 0 ? resalePrice / maxResalePrice : null,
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

    async getResaleDetail(id) {
        assertId(id, "ID tin đăng");

        const listing = await prisma.reSale.findUnique({
            where: { id },
            include: {
                ticket: adminTicketDetails,
                seller: adminSellerDetails,
                buyer: adminBuyerDetails,
                order: {
                    select: {
                        id: true,
                        orderCode: true,
                        status: true,
                        totalAmount: true,
                        platformFee: true,
                        sellerAmount: true,
                        method: true,
                        transactionRef: true,
                        paidAt: true,
                        createdAt: true,
                    },
                },
            },
        });

        if (!listing) throw new NotFoundException("Không tìm thấy tin bán lại");

        const setting = await getResaleSetting();
        const basePrice = Number(listing.ticket?.ticketType?.price || 0);
        const resalePrice = Number(listing.price || 0);
        const maxResalePrice = computeMaxResalePrice({
            ticketTypePrice: basePrice,
            eventMaxPrice: listing.ticket?.event?.maxResalePrice,
            setting,
        });

        const { qrToken, ...safeTicket } = listing.ticket || {};

        return {
            ...listing,
            ticket: safeTicket,
            eventEnded: isEventEnded(listing),
            originalPrice: basePrice,
            priceMultiplier: basePrice > 0 ? resalePrice / basePrice : null,
            maxResalePrice,
            priceRatio: maxResalePrice > 0 ? resalePrice / maxResalePrice : null,
            eventConfig: {
                resaleEnabled: listing.ticket?.event?.resaleEnabled ?? true,
                resaleEndAt: listing.ticket?.event?.resaleEndAt ?? null,
                maxResalePrice: listing.ticket?.event?.maxResalePrice ?? null,
            },
        };
    }

    async getResaleHistory(id) {
        assertId(id, "ID tin đăng");

        await this.detail(id);

        const [order, walletTransactions, notificationRows] = await Promise.all([
            prisma.resaleOrder.findUnique({
                where: { resaleId: id },
                select: {
                    id: true,
                    orderCode: true,
                    status: true,
                    totalAmount: true,
                    paidAt: true,
                    createdAt: true,
                    updatedAt: true,
                },
            }),
            prisma.walletTransaction.findMany({
                where: {
                    referenceType: "RESALE_ORDER",
                    OR: [
                        { referenceId: id },
                        { idempotencyKey: { contains: id } },
                    ],
                },
                orderBy: { createdAt: "desc" },
                take: 50,
                select: {
                    id: true,
                    type: true,
                    status: true,
                    amount: true,
                    description: true,
                    idempotencyKey: true,
                    createdAt: true,
                },
            }),
            prisma.notification.findMany({
                where: {
                    type: {
                        in: [
                            "RESALE_SOLD",
                            "RESALE_PAYMENT_SUCCESS",
                            "RESALE_CANCELLED",
                            "RESALE_CREATED",
                            "RESALE_HIDDEN",
                            "RESALE_RESTORED",
                        ],
                    },
                },
                orderBy: { createdAt: "desc" },
                take: 50,
                select: {
                    id: true,
                    type: true,
                    title: true,
                    body: true,
                    status: true,
                    metadata: true,
                    createdAt: true,
                },
            }),
        ]);

        const events = [];

        const { createdAt } =
            (await prisma.reSale.findUnique({
                where: { id },
                select: { createdAt: true },
            })) || {};

        events.push({
            id: "created",
            type: "CREATED",
            title: "Tin đăng được tạo",
            detail: "Người bán đã đăng vé lên sàn resale.",
            at: createdAt,
        });

        if (order) {
            events.push({
                id: `order-${order.id}`,
                type: "ORDER_CREATED",
                title: "Có người mua vé",
                detail: `Đơn ${order.orderCode} đang chờ thanh toán.`,
                at: order.createdAt,
            });

            if (order.status === "PAID") {
                events.push({
                    id: `paid-${order.id}`,
                    type: "PAID",
                    title: "Giao dịch thành công",
                    detail: `Đơn ${order.orderCode} đã thanh toán.`,
                    at: order.paidAt,
                });
            }
        }

        walletTransactions.forEach((tx) => {
            events.push({
                id: `wallet-${tx.id}`,
                type: "WALLET",
                title: "Ghi nhận giao dịch ví",
                detail: tx.description || tx.type,
                at: tx.createdAt,
                amount: tx.amount,
                status: tx.status,
            });
        });

        const soldNotifications = notificationRows.filter((notification) => {
            const metadata = notification.metadata;
            if (!metadata || typeof metadata !== "object") return false;
            return (
                metadata.orderCode === order?.orderCode ||
                metadata.resaleId === id
            );
        });

        soldNotifications.forEach((notification) => {
            events.push({
                id: `notification-${notification.id}`,
                type: "NOTIFICATION",
                title: notification.title,
                detail: notification.body,
                at: notification.createdAt,
            });
        });

        return events.sort(
            (a, b) => new Date(b.at || 0) - new Date(a.at || 0)
        );
    }

    /**
     * UC-37 - Kiểm duyệt vé bán lại: ẩn tin đang hiển thị.
     * - Kiểm tra tin đăng tồn tại.
     * - Chỉ xử lý khi tin đang AVAILABLE (3a).
     * - Chuyển tin sang CANCELLED (trạng thái bị ẩn) và trả vé về cho người bán.
     * - Gửi thông báo cho người bán kèm lý do.
     */
    async hideResale(id, payload = {}) {
        assertId(id, "ID tin đăng");
        const reason = typeof payload.reason === "string" ? payload.reason.trim() : "";

        if (reason.length < 5) {
            throw new BadRequestException("Vui lòng nhập lý do xử lý (tối thiểu 5 ký tự)");
        }

        const listing = await prisma.reSale.findUnique({
            where: { id },
            include: {
                ticket: {
                    select: {
                        id: true,
                        event: { select: { name: true } },
                    },
                },
            },
        });

        if (!listing) throw new NotFoundException("Không tìm thấy tin bán lại");
        if (listing.status === "CANCELLED") {
            throw new ConflictException("Tin đăng đã bị ẩn");
        }
        if (listing.status !== "AVAILABLE") {
            throw new ConflictException("Chỉ có thể ẩn tin đang bán");
        }

        await prisma.$transaction(async (tx) => {
            const updated = await tx.reSale.updateMany({
                where: { id, status: "AVAILABLE" },
                data: { status: "CANCELLED" },
            });

            if (!updated.count) {
                throw new ConflictException("Tin đăng vừa thay đổi, vui lòng tải lại");
            }

            const restored = await tx.ticket.updateMany({
                where: {
                    id: listing.ticketId,
                    userId: listing.sellerId,
                    status: "RESERVED",
                },
                data: { status: "ISSUED" },
            });

            if (!restored.count) {
                throw new ConflictException("Không thể trả vé về cho người bán");
            }
        });

        await this.notifyListingModerated({
            type: "RESALE_HIDDEN",
            sellerId: listing.sellerId,
            resaleId: id,
            eventName: listing.ticket?.event?.name,
            reason,
            hidden: true,
        });

        return {
            id,
            status: "CANCELLED",
            action: "HIDE",
            reason,
        };
    }

    /**
     * Gửi thông báo cho người bán khi tin bị ẩn.
     * Lỗi thông báo không làm hỏng kết quả kiểm duyệt.
     * @private
     */
    async notifyListingModerated({ type, sellerId, resaleId, eventName, reason, hidden }) {
        try {
            const title = hidden
                ? "Tin bán lại của bạn đã bị ẩn"
                : "Tin bán lại của bạn đã được khôi phục";
            const action = hidden ? "bị ẩn" : "được khôi phục";
            const body = `Tin bán lại${eventName ? ` cho sự kiện "${eventName}"` : ""} của bạn đã ${action} bởi Quản trị viên. Lý do: ${reason}`;

            await notificationService.notify({
                type,
                userId: sellerId,
                title,
                body,
                link: "/my-resales",
                metadata: { resaleId, reason, action: hidden ? "HIDDEN" : "RESTORED" },
            });
        } catch (error) {
            console.error(
                "[Notification] Gửi thông báo kiểm duyệt tin bán lại lỗi:",
                error.code || error.name || error.message
            );
        }
    }

    /**
     * UC-37 - Kiểm duyệt vé bán lại: khôi phục tin đang bị ẩn.
     * - Kiểm tra tin đăng tồn tại.
     * - Chỉ xử lý khi tin đang CANCELLED (3b).
     * - Chuyển tin về AVAILABLE (đang bán) và giữ vé cho người bán.
     * - Gửi thông báo cho người bán.
     */
    async restoreResale(id, payload = {}) {
        assertId(id, "ID tin đăng");
        const reason = typeof payload.reason === "string" ? payload.reason.trim() : "";

        if (reason.length < 5) {
            throw new BadRequestException("Vui lòng nhập lý do xử lý (tối thiểu 5 ký tự)");
        }

        const listing = await prisma.reSale.findUnique({
            where: { id },
            include: {
                ticket: {
                    select: {
                        id: true,
                        eventId: true,
                        status: true,
                        event: { select: { name: true } },
                    },
                },
            },
        });
        if (!listing) throw new NotFoundException("Không tìm thấy tin bán lại");
        if (listing.status !== "CANCELLED") {
            throw new ConflictException("Chỉ có thể khôi phục tin đã hủy/ẩn");
        }
        if (listing.ticket?.status !== "ISSUED") {
            throw new ConflictException("Vé không ở trạng thái có thể đăng bán lại");
        }

        const deadline = listing.ticket?.eventId
            ? await prisma.event.findUnique({
                  where: { id: listing.ticket.eventId },
                  select: { startAt: true, endAt: true },
              })
            : null;

        if (deadline?.endAt && new Date(deadline.endAt) <= new Date()) {
            throw new ConflictException("Sự kiện đã kết thúc, không thể khôi phục tin");
        }

        await prisma.$transaction(async (tx) => {
            const updated = await tx.reSale.updateMany({
                where: { id, status: "CANCELLED" },
                data: { status: "AVAILABLE" },
            });

            if (!updated.count) {
                throw new ConflictException("Tin đăng vừa thay đổi, vui lòng tải lại");
            }

            const reserved = await tx.ticket.updateMany({
                where: {
                    id: listing.ticketId,
                    userId: listing.sellerId,
                    status: "ISSUED",
                },
                data: { status: "RESERVED" },
            });

            if (!reserved.count) {
                throw new ConflictException("Không thể giữ lại vé để bán");
            }
        });

        await this.notifyListingModerated({
            type: "RESALE_RESTORED",
            sellerId: listing.sellerId,
            resaleId: id,
            eventName: listing.ticket?.event?.name,
            reason,
            hidden: false,
        });

        return {
            id,
            status: "AVAILABLE",
            action: "RESTORE",
            reason,
        };
    }
}

module.exports = new AdminResaleService();
