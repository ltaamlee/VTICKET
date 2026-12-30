
const prisma = require("../../config/prisma");
const EventMapper = require("../../mappers/event.mapper");
const {
    BadRequestException,
    ConflictException,
    NotFoundException,
} = require("../../exceptions");
const BaseService = require("../public/base.service");
const { resolvePageSize } = require("../../shared/pageSize");
const { formatVND } = require("../../utils/money");
const {
    getResaleSetting,
    resolveEventResale,
    computeMaxResalePrice,
    ABSOLUTE_MAX_PRICE: MAX_PRICE,
} = require("../../shared/resalePolicy");
const { isObjectId } = require("../../utils/objectId");

class ResaleService extends BaseService{
    constructor(prismaClient = prisma) {
        super(prismaClient);
        this.prisma = prismaClient;
    }

    assertId(id, label = "ID") {
        if (typeof id !== "string" || !isObjectId(id)) {
            throw new BadRequestException(`${label} không hợp lệ`);
        }
    }

    async pagination(page, pageSize) {
        const currentPage = Math.max(1, Math.floor(Number(page) || 1));
        const size = await resolvePageSize(pageSize);

        return {
            currentPage,
            pageSize: size,
            skip: (currentPage - 1) * size,
        };
    }

    paginationResult(pageInfo, total) {
        return {
            currentPage: pageInfo.currentPage,
            pageSize: pageInfo.pageSize,
            total,
            totalPages: Math.ceil(total / pageInfo.pageSize),
        };
    }

    /** Điều kiện chung: vé bán lại còn hiệu lực (sự kiện/suất diễn chưa kết thúc). */
    activeResaleTicketWhere(now = new Date()) {
        return {
            status: "RESERVED",
            checkInAt: { isSet: false },
            resale: { status: "AVAILABLE" },
            ticketType: {
                OR: [
                    { sessionId: null },
                    { sessionId: { isSet: false } },
                    { session: { endAt: { gt: now } } },
                ],
            },
        };
    }

    /**
     * Chi tiết vé dùng cho người MUA và CHỦ VÉ (có mã vé / qrToken).
     */
    get ticketDetails() {
        return {
            select: {
                id: true,
                ticketCode: true,
                qrToken: true,
                status: true,
                event: {
                    select: {
                        id: true,
                        name: true,
                        thumbnailUrl: true,
                        location: true,
                        eventType: true,
                        onlineMeetingUrl: true,
                        startAt: true,
                        endAt: true,
                        status: true,
                        // Cấu hình resale để FE hiển thị hạn chót / giới hạn giá.
                        resaleEnabled: true,
                        resaleEndAt: true,
                    },
                },
                ticketType: {
                    select: {
                        id: true,
                        name: true,
                        price: true,
                        session: {
                            select: {
                                id: true,
                                startAt: true,
                                endAt: true,
                            },
                        },
                    },
                },
                seat: {
                    select: {
                        rowLabel: true,
                        seatNumber: true,
                        zone: {
                            select: {
                                name: true,
                                code: true,
                            },
                        },
                    },
                },
            },
        };
    }

    /**
     * Chi tiết vé cho XEM CÔNG KHAI trên sàn bán lại.
     *
     * KHÔNG trả về `ticketCode` / `qrToken` vì đó là bí mật của vé:
     * người lạ có thể dùng mã đó để check-in hoặc đánh cắp vé.
     * Mã vé chỉ được hiển thị với chủ vé và người đã mua thành công.
     */
    get publicTicketDetails() {
        return {
            select: {
                id: true,
                status: true,
                event: {
                    select: {
                        id: true,
                        name: true,
                        thumbnailUrl: true,
                        location: true,
                        eventType: true,
                        onlineMeetingUrl: true,
                        startAt: true,
                        endAt: true,
                        status: true,
                        // Cấu hình resale để FE hiển thị hạn chót / giới hạn giá.
                        resaleEnabled: true,
                        resaleEndAt: true,
                    },
                },
                ticketType: {
                    select: {
                        id: true,
                        name: true,
                        price: true,
                        session: {
                            select: {
                                id: true,
                                startAt: true,
                                endAt: true,
                            },
                        },
                    },
                },
                seat: {
                    select: {
                        rowLabel: true,
                        seatNumber: true,
                        zone: {
                            select: {
                                name: true,
                                code: true,
                            },
                        },
                    },
                },
            },
        };
    }

    /**
     * Thông tin công khai của người đăng bán vé.
     * Không trả email/số điện thoại để tránh lộ thông tin liên hệ.
     */
    get sellerSummary() {
        return {
            select: {
                id: true,
                username: true,
                profile: {
                    select: {
                        fullName: true,
                        avatar: true,
                    },
                },
            },
        };
    }

    // ==================== PUBLIC LISTINGS ====================

    /**
     * Lấy danh sách SỰ KIỆN đang có vé bán lại (dùng cho trang sàn vé bán lại).
     *
     * Mỗi sự kiện được bổ sung:
     * - `resaleCount`   : số vé đang bán lại
     * - `resaleMinPrice`: giá bán lại thấp nhất
     * - `resaleMaxPrice`: giá bán lại cao nhất
     */
    async listResaleEvents({
        page,
        pageSize,
        keyword,
        categoryId,
        location,
        timeFrame,
        startDate,
        endDate,
        minPrice,
        maxPrice,
        sortBy,
        sortOrder,
    }) {
        const pageInfo = await this.pagination(page, pageSize);
        const search = typeof keyword === "string" ? keyword.trim() : "";

        // Khoảng thời gian diễn ra (theo khung nhanh hoặc ngày tùy chọn).
        const now = new Date();
        const startOfDay = (date) =>
            new Date(date.getFullYear(), date.getMonth(), date.getDate());
        let fromDate = null;
        let toDate = null;

        if (timeFrame === "today") {
            fromDate = startOfDay(now);
            toDate = new Date(fromDate.getTime() + 24 * 60 * 60 * 1000);
        } else if (timeFrame === "this_week") {
            const day = now.getDay() === 0 ? 7 : now.getDay();
            fromDate = startOfDay(new Date(now.getTime() - (day - 1) * 86400000));
            toDate = new Date(fromDate.getTime() + 7 * 86400000);
        } else if (timeFrame === "this_month") {
            fromDate = new Date(now.getFullYear(), now.getMonth(), 1);
            toDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        } else if (timeFrame === "upcoming") {
            fromDate = now;
        }

        if (startDate) {
            const parsed = new Date(startDate);
            if (!Number.isNaN(parsed.getTime())) fromDate = parsed;
        }
        if (endDate) {
            const parsed = new Date(endDate);
            if (!Number.isNaN(parsed.getTime())) {
                parsed.setHours(23, 59, 59, 999);
                toDate = parsed;
            }
        }

        const min = Number(minPrice);
        const max = Number(maxPrice);
        const hasPriceFilter =
            (minPrice !== "" && minPrice !== undefined && Number.isFinite(min)) ||
            (maxPrice !== "" && maxPrice !== undefined && Number.isFinite(max));

        const where = {
            status: "APPROVED",
            endAt: { gte: new Date() },
            ...(fromDate || toDate
                ? {
                    startAt: {
                        ...(fromDate ? { gte: fromDate } : {}),
                        ...(toDate ? { lte: toDate } : {}),
                    },
                }
                : {}),
            ...(typeof location === "string" && location.trim()
                ? {
                    location: {
                        contains: location.trim(),
                        mode: "insensitive",
                    },
                }
                : {}),
            tickets: {
                some: {
                    ...this.activeResaleTicketWhere(),
                    ...(hasPriceFilter
                        ? {
                            resale: {
                                status: "AVAILABLE",
                                price: {
                                    ...(minPrice !== "" && minPrice !== undefined && Number.isFinite(min)
                                        ? { gte: min }
                                        : {}),
                                    ...(maxPrice !== "" && maxPrice !== undefined && Number.isFinite(max)
                                        ? { lte: max }
                                        : {}),
                                },
                            },
                        }
                        : {}),
                },
            },
            ...(search
                ? {
                    name: {
                        contains: search,
                        mode: "insensitive",
                    },
                }
                : {}),
            ...(categoryId
                ? {
                    categoryId,
                }
                : {}),
        };

        const allowedSort = ["startAt", "name", "createdAt"];
        const orderByField = allowedSort.includes(sortBy) ? sortBy : "startAt";
        const orderByDirection = sortOrder === "desc" ? "desc" : "asc";

        const [events, total] = await Promise.all([
            this.prisma.event.findMany({
                where,
                skip: pageInfo.skip,
                take: pageInfo.pageSize,
                orderBy: { [orderByField]: orderByDirection },
                include: {
                    category: {
                        select: { id: true, name: true, slug: true },
                    },
                    organizer: {
                        select: {
                            id: true,
                            username: true,
                            email: true,
                            profile: {
                                select: {
                                    fullName: true,
                                },
                            },
                            organizerProfile: {
                                select: {
                                    organizationName: true,
                                    logo: true,
                                    isVerified: true,
                                },
                            },
                        },
                    },
                    tickets: {
                        where: this.activeResaleTicketWhere(),
                        select: {
                            id: true,
                            resale: {
                                select: {
                                    id: true,
                                    price: true,
                                    createdAt: true,
                                },
                            },
                        },
                    },
                    ticketTypes: {
                        where: { status: "ACTIVE" },
                        select: {
                            id: true,
                            sessionId: true,
                            name: true,
                            price: true,
                            capacity: true,
                            soldQuantity: true,
                            status: true,
                            saleStartAt: true,
                            saleEndAt: true,
                        },
                    },
                },
            }),
            this.prisma.event.count({ where }),
        ]);

        const mapped = events.map((event) => {
            const resales = (event.tickets || [])
                .map((ticket) => ticket.resale)
                .filter(Boolean);
            const prices = resales
                .map((resale) => Number(resale.price))
                .filter((price) => Number.isFinite(price));

            const summary = EventMapper.toEventSummaryResponse(event);

            return {
                ...summary,
                resaleCount: resales.length,
                resaleMinPrice: prices.length ? Math.min(...prices) : null,
                resaleMaxPrice: prices.length ? Math.max(...prices) : null,
            };
        });

        return {
            events: mapped,
            pagination: this.paginationResult(pageInfo, total),
        };
    }

    // Lấy danh sách vé đang được bán lại
    async listListings({ page, pageSize, eventId, keyword }) {
        const pageInfo = await this.pagination(page, pageSize);

        if (eventId) {
            this.assertId(eventId, "ID sự kiện");
        }

        const search = typeof keyword === "string" ? keyword.trim() : "";

        const where = {
            status: "AVAILABLE",
            ticket: {
                ...(eventId || search
                    ? {
                        event: {
                            ...(eventId ? { id: eventId } : {}),
                            ...(search
                                ? {
                                    name: {
                                        contains: search,
                                        mode: "insensitive",
                                    },
                                }
                                : {}),
                            endAt: { gt: new Date() },
                        },
                    }
                    : { event: { endAt: { gt: new Date() } } }),
                status: "RESERVED",
                checkInAt: { isSet: false },
                ...(eventId ? { eventId } : {}),
                ticketType: {
                    OR: [
                        { sessionId: null },
                        { sessionId: { isSet: false } },
                        { session: { endAt: { gt: new Date() } } },
                    ],
                },
            },
        };

        const [listings, total] = await Promise.all([
            this.prisma.reSale.findMany({
                where,
                skip: pageInfo.skip,
                take: pageInfo.pageSize,
                orderBy: { createdAt: "desc" },
                // Công khai: không trả mã vé / qrToken
                include: {
                    ticket: this.publicTicketDetails,
                    seller: this.sellerSummary,
                },
            }),

            this.prisma.reSale.count({ where }),
        ]);

        return {
            listings,
            pagination: this.paginationResult(pageInfo, total),
        };
    }

    // Lấy chi tiết tin bán vé
    // @param userId - ID người xem (nếu đã đăng nhập). Chỉ chủ vé hoặc
    //                 người đã mua mới được thấy mã vé / qrToken.
    async getListing({ resaleId, userId }) {
        this.assertId(resaleId, "ID tin đăng");

        const listing = await this.prisma.reSale.findFirst({
            where: {
                id: resaleId,
                status: "AVAILABLE",
                ticket: {
                    status: "RESERVED",
                    checkInAt: { isSet: false },
                    event: { endAt: { gt: new Date() } },
                    ticketType: {
                        OR: [
                            { sessionId: null },
                            { sessionId: { isSet: false } },
                            { session: { endAt: { gt: new Date() } } },
                        ],
                    },
                },
            },
            include: {
                ticket: this.publicTicketDetails,
                seller: this.sellerSummary,
            },
        });

        if (!listing) {
            throw new NotFoundException("Không tìm thấy tin bán vé");
        }

        // Chỉ chủ vé (người đang bán) được thấy mã vé của chính mình.
        // Người mua sẽ nhận mã vé sau khi giao dịch thành công.
        if (userId && listing.sellerId === userId) {
            const full = await this.prisma.reSale.findFirst({
                where: { id: resaleId },
                include: {
                    ticket: this.ticketDetails,
                    seller: this.sellerSummary,
                },
            });

            if (full) {
                return full;
            }
        }

        return listing;
    }

    /**
     * Chi tiết tin đăng theo vai trò người xem.
     *
     * Quyền ở mức tài nguyên (resource-level):
     * - Khách / người lạ: chỉ xem được tin đang AVAILABLE (không có mã vé).
     * - Người bán (sellerId): xem mọi trạng thái tin của chính mình + mã vé.
     * - Người mua (buyerId hoặc chủ đơn ResaleOrder): xem tin mình đã mua.
     * - ADMIN: xem mọi tin, mọi trạng thái.
     * - ORGANIZER: chỉ tin thuộc sự kiện do mình tổ chức.
     *
     * Trả kèm `viewer` để FE chọn bố cục (người bán / người mua / quản trị)
     * mà không phải tự suy luận quyền.
     */
    async getListingDetail({ resaleId, user }) {
        this.assertId(resaleId, "ID tin đăng");

        const userId = user?.id;
        const role = user?.role;

        const listing = await this.prisma.reSale.findUnique({
            where: { id: resaleId },
            include: {
                ticket: {
                    include: {
                        event: {
                            select: {
                                id: true,
                                name: true,
                                thumbnailUrl: true,
                                location: true,
                                startAt: true,
                                endAt: true,
                                status: true,
                                organizerId: true,
                                resaleEnabled: true,
                                resaleEndAt: true,
                            },
                        },
                        ticketType: {
                            select: {
                                id: true,
                                name: true,
                                price: true,
                                session: { select: { id: true, startAt: true, endAt: true } },
                            },
                        },
                        seat: {
                            select: {
                                rowLabel: true,
                                seatNumber: true,
                                zone: { select: { name: true, code: true } },
                            },
                        },
                    },
                },
                order: {
                    select: {
                        id: true,
                        orderCode: true,
                        userId: true,
                        status: true,
                        totalAmount: true,
                        platformFee: true,
                        sellerAmount: true,
                        method: true,
                        transactionRef: true,
                        expiresAt: true,
                        paidAt: true,
                        createdAt: true,
                        updatedAt: true,
                    },
                },
                seller: { select: { id: true, username: true, profile: { select: { fullName: true, avatar: true } } } },
                buyer: { select: { id: true, username: true, profile: { select: { fullName: true, avatar: true } } } },
            },
        });

        if (!listing) {
            throw new NotFoundException("Không tìm thấy tin bán vé");
        }

        const isSeller = Boolean(userId) && listing.sellerId === userId;
        const isBuyer =
            Boolean(userId) &&
            (listing.buyerId === userId || listing.order?.userId === userId);
        const isAdmin = role === "ADMIN";
        const isOrganizer =
            role === "ORGANIZER" &&
            Boolean(userId) &&
            listing.ticket?.event?.organizerId === userId;

        if (!isAdmin && !isSeller && !isBuyer && !isOrganizer) {
            // Người lạ chỉ xem được tin đang mở bán và sự kiện chưa kết thúc.
            const now = new Date();
            const eventEnded =
                (listing.ticket?.event?.endAt && new Date(listing.ticket.event.endAt) <= now) ||
                (listing.ticket?.ticketType?.session?.endAt &&
                    new Date(listing.ticket.ticketType.session.endAt) <= now);
            if (listing.status !== "AVAILABLE" || eventEnded) {
                throw new NotFoundException("Không tìm thấy tin bán vé");
            }
            return {
                ...this.publicListingView(listing),
                viewer: { scope: "PUBLIC", canViewTicketCode: false, canManage: false },
            };
        }

        const scope = isAdmin
            ? "ADMIN"
            : isOrganizer
              ? "ORGANIZER"
              : isSeller
                ? "SELLER"
                : "BUYER";

        // Chỉ ADMIN được thấy đầy đủ dữ liệu định danh/phí của cả hai bên.
        // ORGANIZER chỉ cần tên hiển thị để giám sát trong phạm vi sự kiện.
        // BUYER không cần thông tin ví/ngân hàng hay học vị của người bán.
        const canViewFullFinancial = isAdmin;
        // Organizer chỉ giám sát tin đăng trong sự kiện của mình;
        // không cần mã vé/QR của vé đang bán lại (tránh dùng QR check-in hộ).
        const canViewTicketCode = isAdmin || isSeller || isBuyer;

        // Fe payload theo scope: người mua không nhận profile/email của người bán,
        // organizer chỉ nhận tên hiển thị; admin giữ đầy đủ cho đối soát.
        const seller = isAdmin
            ? { ...listing.seller, ...(listing.seller?.email ? { email: listing.seller.email } : {}) }
            : isOrganizer || isSeller
              ? {
                    id: listing.seller?.id,
                    username: listing.seller?.username,
                    profile: {
                        fullName: listing.seller?.profile?.fullName,
                        avatar: listing.seller?.profile?.avatar,
                    },
                }
              : undefined;

        const buyer = isAdmin || isOrganizer
            ? {
                id: listing.buyer?.id,
                username: listing.buyer?.username,
                profile: {
                    fullName: listing.buyer?.profile?.fullName,
                    avatar: listing.buyer?.profile?.avatar,
                },
            }
            : undefined;

        const order = canViewFullFinancial || isSeller || isBuyer
            ? listing.order
            : listing.order
              ? {
                    id: listing.order.id,
                    orderCode: listing.order.orderCode,
                    status: listing.order.status,
                    totalAmount: listing.order.totalAmount,
                    paidAt: listing.order.paidAt,
                    createdAt: listing.order.createdAt,
                }
              : null;

        const detail = {
            ...listing,
            seller,
            buyer,
            order,
            // Ản ID thô theo scope; endpoint quản trị riêng vẫn trả đầy đủ cho ADMIN.
            ...(isAdmin
                ? {}
                : {
                      sellerId: undefined,
                      buyerId: undefined,
                      order: order
                          ? { ...order, userId: undefined }
                          : order,
                  }),
            ticket: this.stripTicketSecrets(listing.ticket, canViewTicketCode),
            originalPrice: Number(listing.ticket?.ticketType?.price || 0),
            priceMultiplier:
                Number(listing.ticket?.ticketType?.price) > 0
                    ? Number(listing.price) / Number(listing.ticket?.ticketType?.price)
                    : null,
            viewer: {
                scope,
                canViewTicketCode,
                canViewFullFinancial,
                // Người bán hủy tin đang bán; Admin xử lý qua endpoint quản trị riêng.
                canManage: isSeller && listing.status === "AVAILABLE",
            },
        };

        return detail;
    }

    /** Bỏ mã vé / QR khi người xem không đủ quyền. */
    stripTicketSecrets(ticket, allowed) {
        if (!ticket) return ticket;
        if (allowed) return ticket;
        const { ticketCode, qrToken, ...rest } = ticket;
        return rest;
    }

    /** Rút gọn thông tin công khai của một tin đăng. */
    publicListingView(listing) {
        return {
            id: listing.id,
            price: listing.price,
            status: listing.status,
            createdAt: listing.createdAt,
            seller: listing.seller,
            ticket: this.stripTicketSecrets(listing.ticket, false),
        };
    }

    /**
     * Lịch sử tin đăng của chính người bán / người mua (không phải Admin):
     * các mốc có thật trong dữ liệu - tạo tin, đơn mua, thanh toán, ví,
     * thông báo gửi tới chính người xem.
     */
    async getListingHistory({ resaleId, user }) {
        this.assertId(resaleId, "ID tin đăng");

        const listing = await this.prisma.reSale.findUnique({
            where: { id: resaleId },
            select: {
                id: true,
                sellerId: true,
                buyerId: true,
                status: true,
                price: true,
                createdAt: true,
                updatedAt: true,
                order: {
                    select: {
                        id: true,
                        orderCode: true,
                        userId: true,
                        status: true,
                        totalAmount: true,
                        sellerAmount: true,
                        platformFee: true,
                        paidAt: true,
                        createdAt: true,
                        updatedAt: true,
                    },
                },
                ticket: { select: { event: { select: { organizerId: true } } } },
            },
        });

        if (!listing) throw new NotFoundException("Không tìm thấy tin bán vé");

        const userId = user?.id;
        const role = user?.role;
        const isSeller = Boolean(userId) && listing.sellerId === userId;
        const isBuyer =
            Boolean(userId) &&
            (listing.buyerId === userId || listing.order?.userId === userId);
        const isAdmin = role === "ADMIN";
        const isOrganizer =
            role === "ORGANIZER" &&
            Boolean(userId) &&
            listing.ticket?.event?.organizerId === userId;

        if (!isAdmin && !isSeller && !isBuyer && !isOrganizer) {
            throw new NotFoundException("Không tìm thấy tin bán vé");
        }

        const order = listing.order;
        const events = [
            {
                id: "created",
                type: "CREATED",
                title: "Tin đăng được tạo",
                detail: "Vé được đưa lên sàn bán lại.",
                at: listing.createdAt,
            },
        ];

        if (order) {
            events.push({
                id: `order-${order.id}`,
                type: "ORDER_CREATED",
                title: "Có người đặt mua",
                detail: `Đơn ${order.orderCode} được tạo, đang giữ vé để thanh toán.`,
                at: order.createdAt,
                status: order.status,
            });

            if (order.status === "PAID") {
                events.push({
                    id: `paid-${order.id}`,
                    type: "PAID",
                    title: "Thanh toán thành công",
                    detail: `Đơn ${order.orderCode} đã thanh toán, vé được chuyển cho người mua.`,
                    at: order.paidAt,
                    amount: order.totalAmount,
                });
            } else if (["CANCELLED", "EXPIRED"].includes(order.status)) {
                events.push({
                    id: `closed-${order.id}`,
                    type: order.status,
                    title: order.status === "EXPIRED" ? "Đơn hết hạn" : "Đơn đã hủy",
                    detail: "Vé được trả lại cho người bán.",
                    at: order.updatedAt,
                    status: order.status,
                });
            }
        }

        // Người xem chỉ thấy giao dịch ví liên quan tới chính mình
        // (người bán nhận tiền bán, người mua thấy khoản đã trả) - Admin/Organizer
        // xem qua màn hình quản trị riêng.
        if ((isSeller || isBuyer) && userId) {
            const walletTransactions = await this.prisma.walletTransaction.findMany({
                where: {
                    wallet: { userId },
                    referenceType: "RESALE_ORDER",
                    ...(order ? { referenceId: order.id } : { id: "none" }),
                },
                orderBy: { createdAt: "desc" },
                take: 20,
                select: {
                    id: true,
                    type: true,
                    status: true,
                    amount: true,
                    description: true,
                    createdAt: true,
                },
            });

            walletTransactions.forEach((tx) => {
                events.push({
                    id: `wallet-${tx.id}`,
                    type: "WALLET",
                    title: tx.type === "RESALE_SALE" ? "Nhận tiền bán vé" : "Giao dịch ví",
                    detail: tx.description || tx.type,
                    at: tx.createdAt,
                    amount: tx.amount,
                    status: tx.status,
                });
            });

            const notifications = await this.prisma.notification.findMany({
                where: {
                    userId,
                    type: {
                        in: [
                            "RESALE_SOLD",
                            "RESALE_PAYMENT_SUCCESS",
                            "RESALE_CANCELLED",
                            "RESALE_CREATED",
                        ],
                    },
                    ...(order
                        ? { metadata: { path: ["orderCode"], equals: order.orderCode } }
                        : {}),
                },
                orderBy: { createdAt: "desc" },
                take: 20,
                select: {
                    id: true,
                    type: true,
                    title: true,
                    body: true,
                    createdAt: true,
                },
            });

            notifications.forEach((notification) => {
                events.push({
                    id: `notification-${notification.id}`,
                    type: "NOTIFICATION",
                    title: notification.title,
                    detail: notification.body,
                    at: notification.createdAt,
                });
            });
        }

        return events.sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));
    }

    // ==================== SELLER ====================

    // Lấy vé có thể bán lại
    async listMyTickets({ userId, page, pageSize }) {
        this.assertId(userId, "ID người dùng");

        const pageInfo = await this.pagination(page, pageSize);

        const now = new Date();
        const resaleSetting = await getResaleSetting();

        // Sàn đang đóng -> không còn vé nào đăng bán được.
        if (resaleSetting.enabled === false) {
            return {
                tickets: [],
                pagination: this.paginationResult(pageInfo, 0),
            };
        }

        const where = {
            userId,
            status: "ISSUED",
            checkInAt: { isSet: false },
            OR: [{ resale: null }, { resale: { status: "CANCELLED" } }],
            event: {
                status: "APPROVED",
                endAt: { gt: now },
            },
        };

        // Hạn chót đăng bán / BTC bật-tắt resale được kiểm tra khi gắn cờ
        // `canResell` bên dưới (KHÔNG lọc ở DB vì sự kiện cũ có thể chưa có
        // field resaleEndAt / resaleEnabled -> lọc trong DB sẽ loại nhầm).

        const [tickets, total] = await Promise.all([
            this.prisma.ticket.findMany({
                where,
                skip: pageInfo.skip,
                take: pageInfo.pageSize,
                orderBy: { issuedAt: "desc" },
                ...this.ticketDetails,
            }),

            this.prisma.ticket.count({ where }),
        ]);

        // Chỉ trả về các vé thực sự được phép bán lại theo chính sách hiện hành
        // (BTC bật resale, còn hạn chót, sự kiện đã duyệt).
        const sellable = [];

        for (const ticket of tickets) {
            const policy = await resolveEventResale(ticket.event, {
                setting: resaleSetting,
                now,
            });

            if (policy.enabled) sellable.push(ticket);
        }

        return {
            tickets: sellable,
            pagination: this.paginationResult(pageInfo, total),
        };
    }

    // Lấy toàn bộ vé đang sở hữu kèm trạng thái bán lại (dùng cho trang "Vé của tôi")
    async listMyOwnedTickets({ userId, page, pageSize }) {
        this.assertId(userId, "ID người dùng");

        const pageInfo = await this.pagination(page, pageSize);

        const where = {
            userId,
            status: { in: ["ISSUED", "RESERVED", "CHECKED_IN"] },
        };

        const [tickets, total] = await Promise.all([
            this.prisma.ticket.findMany({
                where,
                skip: pageInfo.skip,
                take: pageInfo.pageSize,
                orderBy: { issuedAt: "desc" },
                select: {
                    id: true,
                    ticketCode: true,
                    qrToken: true,
                    status: true,
                    issuedAt: true,
                    checkInAt: true,
                    event: {
                        select: {
                            id: true,
                            name: true,
                            thumbnailUrl: true,
                            location: true,
                            eventType: true,
                            onlineMeetingUrl: true,
                            startAt: true,
                            endAt: true,
                            status: true,
                        },
                    },
                    ticketType: {
                        select: {
                            id: true,
                            name: true,
                            price: true,
                            session: {
                                select: {
                                    id: true,
                                    startAt: true,
                                    endAt: true,
                                },
                            },
                        },
                    },
                    seat: {
                        select: {
                            rowLabel: true,
                            seatNumber: true,
                            zone: {
                                select: {
                                    name: true,
                                    code: true,
                                },
                            },
                        },
                    },
                    resale: {
                        select: {
                            id: true,
                            price: true,
                            status: true,
                            buyerId: true,
                            createdAt: true,
                        },
                    },
                },
            }),

            this.prisma.ticket.count({ where }),
        ]);

        const now = new Date();

        // Giai đoạn của sự kiện theo suất diễn (nếu có) hoặc theo sự kiện:
        // UPCOMING = sắp diễn ra, ONGOING = đang diễn ra, ENDED = đã kết thúc.
        const resolveEventPhase = (ticket) => {
            const session = ticket.ticketType?.session;
            const event = ticket.event || {};
            const startAt = session?.startAt || event.startAt;
            const endAt = session?.endAt || event.endAt;

            if (!startAt) return "UPCOMING";
            if (endAt && new Date(endAt) < now) return "ENDED";
            if (new Date(startAt) <= now) return "ONGOING";
            return "UPCOMING";
        };

        // Gắn cờ bán lại được / không, để FE không phải tự suy luận
        const resaleSetting = await getResaleSetting();
        const policyCache = new Map();

        const resolvePolicy = async (event) => {
            const key = event?.id || "unknown";

            if (!policyCache.has(key)) {
                policyCache.set(
                    key,
                    await resolveEventResale(event, { setting: resaleSetting, now })
                );
            }

            return policyCache.get(key);
        };

        const decorated = [];

        for (const ticket of tickets) {
            const event = ticket.event || {};
            const isOnline = event.eventType === "ONLINE" ||
                ["online", "trực tuyến", "zoom", "meet"].some((keyword) =>
                    String(event.location || "").toLowerCase().includes(keyword)
                );
            const resale = ticket.resale;
            const policy = await resolvePolicy(event);

            const hasActiveResale = Boolean(resale && resale.status !== "CANCELLED");
            const canResell =
                !hasActiveResale &&
                ticket.status === "ISSUED" &&
                !ticket.checkInAt &&
                policy.enabled;

            decorated.push({
                ...ticket,
                // Vé online không dùng QR check-in nên không trả qrToken về client.
                qrToken: isOnline ? null : ticket.qrToken,
                canResell,
                resaleBlockedReason: canResell || hasActiveResale ? null : policy.reason,
                resaleDeadline: policy.deadline,
                // Giá bán lại tối đa cho vé này (null khi không thể bán lại).
                maxResalePrice: canResell
                    ? computeMaxResalePrice({
                        ticketTypePrice: ticket.ticketType?.price,
                        setting: resaleSetting,
                    })
                    : null,
                isOnResale: Boolean(resale && resale.status === "AVAILABLE"),
                isResaleSold: Boolean(resale && resale.status === "SOLD"),
                eventPhase: resolveEventPhase(ticket),
            });
        }

        return {
            tickets: decorated,
            pagination: this.paginationResult(pageInfo, total),
        };
    }

    // Lấy danh sách tin bán của người dùng
    async listMine({ userId, page, pageSize, status }) {
        this.assertId(userId, "ID người dùng");

        const pageInfo = await this.pagination(page, pageSize);

        const where = { sellerId: userId };
        if (status && ["AVAILABLE", "SOLD", "CANCELLED"].includes(status)) {
            where.status = status;
        }

        const [listings, total] = await Promise.all([
            this.prisma.reSale.findMany({
                where,
                skip: pageInfo.skip,
                take: pageInfo.pageSize,
                orderBy: { updatedAt: "desc" },
                include: {
                    ticket: this.ticketDetails,
                    seller: this.sellerSummary,
                },
            }),

            this.prisma.reSale.count({ where }),
        ]);

        return {
            listings,
            pagination: this.paginationResult(pageInfo, total),
        };
    }

    // Đăng bán vé
    async createListing({ userId, ticketId, price }) {
        this.assertId(userId, "ID người dùng");
        this.assertId(ticketId, "ID vé");

        if (
            typeof price !== "number" ||
            !Number.isFinite(price) ||
            price < 0 ||
            price > MAX_PRICE
        ) {
            throw new BadRequestException(
                `Giá bán phải từ 0 đến ${formatVND(MAX_PRICE, false)} VND`
            );
        }

        // Giá bán luôn là số nguyên (VND không có phần thập phân).
        // Cổng thanh toán yêu cầu order_amount là số nguyên, nên làm tròn
        // ngay khi đăng tin để giá trị nhất quán xuyên suốt vòng đời đơn.
        const normalizedPrice = Math.round(price);
        if (!Number.isSafeInteger(normalizedPrice)) {
            throw new BadRequestException("Giá bán không hợp lệ");
        }

        // Cổng thanh toán chỉ nhận đơn có giá trị > 0.
        if (normalizedPrice <= 0) {
            throw new BadRequestException(
                "Giá bán lại phải lớn hơn 0 đ"
            );
        }

        const resaleSetting = await getResaleSetting();

        if (resaleSetting.enabled === false) {
            throw new ConflictException(
                "Sàn bán lại vé đang tạm đóng trên hệ thống"
            );
        }

        try {
            return await this.prisma.$transaction(async (tx) => {
                const ticket = await tx.ticket.findFirst({
                    where: {
                        id: ticketId,
                        userId,
                    },
                    include: {
                        event: true,
                        ticketType: true,
                        resale: true,
                    },
                });

                if (!ticket) {
                    throw new NotFoundException(
                        "Không tìm thấy vé thuộc tài khoản của bạn"
                    );
                }

                const now = new Date();

                if (
                    ticket.status !== "ISSUED" ||
                    ticket.checkInAt ||
                    (ticket.resale && ticket.resale.status !== "CANCELLED") ||
                    ticket.event.status !== "APPROVED" ||
                    ticket.event.endAt <= now
                ) {
                    throw new ConflictException(
                        "Vé này không đủ điều kiện để bán lại"
                    );
                }

                // Chính sách resale của sự kiện (BTC) + toàn hệ thống (Admin).
                const policy = await resolveEventResale(ticket.event, {
                    setting: resaleSetting,
                    now,
                });

                if (!policy.enabled) {
                    throw new ConflictException(policy.reason);
                }

                // Giới hạn giá: không vượt giá gốc * hệ số của Admin.
                const maxPrice = computeMaxResalePrice({
                    ticketTypePrice: ticket.ticketType?.price,
                    setting: resaleSetting,
                });

                if (normalizedPrice > maxPrice) {
                    throw new BadRequestException(
                        `Giá bán lại tối đa cho vé này là ${formatVND(maxPrice)}`
                    );
                }

                const updated = await tx.ticket.updateMany({
                    where: {
                        id: ticketId,
                        userId,
                        status: "ISSUED",
                        checkInAt: { isSet: false },
                    },
                    data: {
                        status: "RESERVED",
                    },
                });

                if (!updated.count) {
                    throw new ConflictException(
                        "Vé vừa được cập nhật, vui lòng thử lại"
                    );
                }

                return tx.reSale.upsert({
                    where: { ticketId },
                    create: {
                        ticketId,
                        sellerId: userId,
                        price: normalizedPrice,
                    },
                    update: {
                        sellerId: userId,
                        price: normalizedPrice,
                        status: "AVAILABLE",
                        buyerId: null,
                    },
                    include: {
                        ticket: this.ticketDetails,
                    },
                });
            });
        } catch (error) {
            if (error?.code === "P2002" || error?.code === "P2034") {
                throw new ConflictException(
                    "Vé đã được đăng bán hoặc vừa thay đổi, vui lòng tải lại"
                );
            }

            throw error;
        }
    }

    // Hủy tin bán vé
    async cancelListing({ userId, resaleId }) {
        this.assertId(userId, "ID người dùng");
        this.assertId(resaleId, "ID tin đăng");

        try {
            return await this.prisma.$transaction(async (tx) => {
                const listing = await tx.reSale.findFirst({
                    where: {
                        id: resaleId,
                        sellerId: userId,
                    },
                });

                if (!listing) {
                    throw new NotFoundException(
                        "Không tìm thấy tin bán vé của bạn"
                    );
                }

                if (listing.status !== "AVAILABLE") {
                    throw new ConflictException(
                        "Tin bán không còn khả dụng để hủy"
                    );
                }

                const changed = await tx.reSale.updateMany({
                    where: {
                        id: resaleId,
                        sellerId: userId,
                        status: "AVAILABLE",
                    },
                    data: {
                        status: "CANCELLED",
                    },
                });

                if (!changed.count) {
                    throw new ConflictException(
                        "Tin bán vừa được cập nhật, vui lòng thử lại"
                    );
                }

                const restored = await tx.ticket.updateMany({
                    where: {
                        id: listing.ticketId,
                        userId,
                        status: "RESERVED",
                        checkInAt: { isSet: false },
                    },
                    data: {
                        status: "ISSUED",
                    },
                });

                if (!restored.count) {
                    throw new ConflictException(
                        "Không thể trả vé về tài khoản người bán"
                    );
                }

                return {
                    id: resaleId,
                    status: "CANCELLED",
                };
            });
        } catch (error) {
            if (error?.code === "P2034") {
                throw new ConflictException(
                    "Tin bán vừa được cập nhật, vui lòng thử lại"
                );
            }

            throw error;
        }
    }

    // ==================== BUYER ====================

    /**
     * Mua lại vé - tạo đơn hàng thanh toán.
     *
     * Vé KHÔNG được chuyển ngay. Vé được giữ (RESERVED) cho người mua trong
     * thời gian thanh toán. Chỉ khi thanh toán thành công (qua cổng SePay)
     * thì vé mới được chuyển sang người mua kèm mã vé và QR MỚI.
     */
    async purchaseListing({ userId, resaleId }) {
        const { createResaleOrder } = require("./resaleOrder.service");
        return createResaleOrder({ userId, resaleId });
    }

    /**
     * Lấy chi tiết đơn mua vé bán lại.
     *
     * @param {boolean} sync - đối soát chủ động với SePay (dùng khi vừa quay
     *   lại từ cổng thanh toán, phòng khi IPN đến trễ).
     */
    async getPurchaseOrder({ userId, orderId, sync = false }) {
        const { getResaleOrder } = require("./resaleOrder.pay");
        return getResaleOrder({ userId, orderId, sync });
    }

    /**
     * Khởi tạo thanh toán đơn mua vé bán lại qua cổng SePay.
     */
    async checkoutPurchaseOrder({ userId, orderId }) {
        const { checkoutResaleOrder } = require("./resaleOrder.pay");
        return checkoutResaleOrder({ userId, orderId });
    }

    /**
     * Hủy đơn mua vé bán lại.
     */
    async cancelPurchaseOrder({ userId, orderId }) {
        const { cancelResaleOrder } = require("./resaleOrder.cancel");
        return cancelResaleOrder({ userId, orderId });
    }

    // Lấy danh sách vé đã mua lại
    async listPurchases({ userId, page, pageSize }) {
        this.assertId(userId, "ID người dùng");

        const pageInfo = await this.pagination(page, pageSize);

        const where = {
            buyerId: userId,
            status: "SOLD",
        };

        const [listings, total] = await Promise.all([
            this.prisma.reSale.findMany({
                where,
                skip: pageInfo.skip,
                take: pageInfo.pageSize,
                orderBy: { updatedAt: "desc" },
                include: {
                    ticket: this.ticketDetails,
                },
            }),

            this.prisma.reSale.count({ where }),
        ]);

        return {
            listings,
            pagination: this.paginationResult(pageInfo, total),
        };
    }
}

module.exports = new ResaleService();