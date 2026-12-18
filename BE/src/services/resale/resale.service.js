
const prisma = require("../../config/prisma");
const EventMapper = require("../../mappers/event.mapper");
const {
    BadRequestException,
    ConflictException,
    NotFoundException,
} = require("../../exceptions");
const BaseService = require("../public/base.service");
const { resolvePageSize } = require("../../shared/pageSize");
const {
    getResaleSetting,
    resolveEventResale,
    computeMaxResalePrice,
} = require("../../shared/resalePolicy");

const OBJECT_ID = /^[a-f\d]{24}$/i;
const MAX_PRICE = 1_000_000_000;

class ResaleService extends BaseService{
    constructor(prismaClient = prisma) {
        super(prismaClient);
        this.prisma = prismaClient;
    }

    assertId(id, label = "ID") {
        if (typeof id !== "string" || !OBJECT_ID.test(id)) {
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
                        startAt: true,
                        endAt: true,
                        status: true,
                        // Cấu hình resale để FE hiển thị hạn chót / giới hạn giá.
                        resaleEnabled: true,
                        resaleEndAt: true,
                        maxResalePrice: true,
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
                        startAt: true,
                        endAt: true,
                        status: true,
                        // Cấu hình resale để FE hiển thị hạn chót / giới hạn giá.
                        resaleEnabled: true,
                        resaleEndAt: true,
                        maxResalePrice: true,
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
                    status: "RESERVED",
                    checkInAt: undefined,
                    resale: {
                        status: "AVAILABLE",
                        ...(hasPriceFilter
                            ? {
                                price: {
                                    ...(minPrice !== "" && minPrice !== undefined && Number.isFinite(min)
                                        ? { gte: min }
                                        : {}),
                                    ...(maxPrice !== "" && maxPrice !== undefined && Number.isFinite(max)
                                        ? { lte: max }
                                        : {}),
                                },
                            }
                            : {}),
                    },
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
                        where: {
                            status: "RESERVED",
                            checkInAt: undefined,
                            resale: { status: "AVAILABLE" },
                        },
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
            ...(eventId || search
                ? {
                    ticket: {
                        ...(eventId ? { eventId } : {}),
                        ...(search
                            ? {
                                event: {
                                    name: {
                                        contains: search,
                                        mode: "insensitive",
                                    },
                                },
                            }
                            : {}),
                    },
                }
                : {}),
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
            // Prisma + MongoDB: filter "checkInAt: null" chỉ match field ĐÃ TỒN TẠI
            // và bằng null. Field chưa từng được set sẽ bị bỏ qua -> dùng undefined.
            checkInAt: undefined,
            resale: null,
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
            const resale = ticket.resale;
            const policy = await resolvePolicy(event);

            const canResell =
                !resale &&
                ticket.status === "ISSUED" &&
                !ticket.checkInAt &&
                policy.enabled;

            decorated.push({
                ...ticket,
                canResell,
                resaleBlockedReason: canResell || resale ? null : policy.reason,
                resaleDeadline: policy.deadline,
                // Giá bán lại tối đa cho vé này (null khi không thể bán lại).
                maxResalePrice: canResell
                    ? computeMaxResalePrice({
                        ticketTypePrice: ticket.ticketType?.price,
                        eventMaxPrice: policy.maxPrice,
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
    async listMine({ userId, page, pageSize }) {
        this.assertId(userId, "ID người dùng");

        const pageInfo = await this.pagination(page, pageSize);

        const where = { sellerId: userId };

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
                `Giá bán phải từ 0 đến ${MAX_PRICE.toLocaleString("vi-VN")} VND`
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
                    ticket.resale ||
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

                // Giới hạn giá: không vượt giá gốc * hệ số, giới hạn sự kiện.
                const maxPrice = computeMaxResalePrice({
                    ticketTypePrice: ticket.ticketType?.price,
                    eventMaxPrice: policy.maxPrice,
                    setting: resaleSetting,
                });

                if (normalizedPrice > maxPrice) {
                    throw new BadRequestException(
                        `Giá bán lại tối đa cho vé này là ${maxPrice.toLocaleString("vi-VN")} đ`
                    );
                }

                const updated = await tx.ticket.updateMany({
                    where: {
                        id: ticketId,
                        userId,
                        status: "ISSUED",
                        // undefined: bỏ qua điều kiện check-in (xem giải thích ở listMyTickets)
                        checkInAt: undefined,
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

                return tx.reSale.create({
                    data: {
                        ticketId,
                        sellerId: userId,
                        price: normalizedPrice,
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
                        // undefined: bỏ qua điều kiện check-in (xem giải thích ở listMyTickets)
                        checkInAt: undefined,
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