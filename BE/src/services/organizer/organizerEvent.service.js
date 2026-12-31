const prisma = require("../../config/prisma");
const { EventType } = require("@prisma/client");
const generateSlug = require("../../utils/generateSlug");
const { EventStatus, isValidEventStatus, getEventStatus, syncEndedEvents } = require("../../shared/eventStatus");
const { resolvePageSize } = require("../../shared/pageSize");
const { assertNoVenueTimeConflict } = require("../../shared/venueConflict");
const { extractOnlineMeetingUrl, stripOnlineMeetingUrl } = require("../../shared/onlineMeeting");
const BaseService = require("../public/base.service");
const organizerZoneService = require("./zone/organizerZone.service");

class OrganizerEventService extends BaseService {
    handlePrismaError(error) {
        if (error.code === "P2002") {
            this.throwError(
                "Slug này đã tồn tại. Vui lòng chọn slug khác.",
                409
            );
        }

        throw error;
    }

    validateOrganizer(organizerId) {
        if (!organizerId) {
            this.throwError(
                "Không xác định được tài khoản Ban tổ chức",
                401
            );
        }
    }

    parseDate(value, fieldName) {
        const date = new Date(value);

        if (!value || Number.isNaN(date.getTime())) {
            this.throwError(`${fieldName} không hợp lệ`);
        }

        return date;
    }

    validateEventType(eventType) {
        if (!Object.values(EventType).includes(eventType)) {
            this.throwError("Hình thức tổ chức sự kiện không hợp lệ");
        }
    }

    isOnlineEvent(event) {
        if (event?.eventType) return event.eventType === EventType.ONLINE;
        const location = String(event?.location || "").toLowerCase();
        return ["online", "trực tuyến", "zoom", "meet"].some((keyword) =>
            location.includes(keyword)
        );
    }

    validateMaxTicketsPerOrder(value) {
        if (value !== null && (!Number.isInteger(value) || value < 1 || value > 10)) {
            this.throwError("Số vé tối đa mỗi lượt mua phải từ 1 đến 10");
        }
    }

    validateSeatSelectionMode(value) {
        if (!["AUTO", "MANUAL"].includes(value)) {
            this.throwError("Cách chọn ghế không hợp lệ");
        }
    }

    /**
     * Kiểm tra & chuẩn hoá cấu hình resale của sự kiện.
     * @returns {{resaleEnabled?: boolean, resaleEndAt?: Date|null}}
     */
    validateResaleConfig({ resaleEnabled, resaleEndAt }, { startAt, endAt } = {}) {
        const data = {};

        if (resaleEnabled !== undefined) {
            if (typeof resaleEnabled !== "boolean") {
                this.throwError("Trạng thái bán lại vé không hợp lệ");
            }
            data.resaleEnabled = resaleEnabled;
        }

        if (resaleEndAt !== undefined) {
            if (resaleEndAt === null || resaleEndAt === "") {
                data.resaleEndAt = null;
            } else {
                const deadline = this.parseDate(
                    resaleEndAt,
                    "Hạn chót bán lại vé"
                );

                if (startAt && deadline > new Date(startAt)) {
                    this.throwError(
                        "Hạn chót bán lại vé không được sau thời gian bắt đầu sự kiện"
                    );
                }

                if (endAt && deadline > new Date(endAt)) {
                    this.throwError(
                        "Hạn chót bán lại vé không được sau thời gian kết thúc sự kiện"
                    );
                }

                data.resaleEndAt = deadline;
            }
        }

        return data;
    }

    async validateCategory(categoryId) {
        if (!categoryId) {
            this.throwError("Vui lòng chọn danh mục sự kiện");
        }

        const category = await prisma.category.findUnique({
            where: { id: categoryId },
            select: { id: true },
        });

        if (!category) {
            this.throwError("Danh mục không tồn tại", 404);
        }
    }

    async validateSlug(slug, excludeEventId = null) {
        if (typeof slug !== "string" || !slug.trim()) {
            this.throwError("Slug không được để trống");
        }

        const existingEvent = await prisma.event.findUnique({
            where: {
                slug: slug.trim(),
            },
            select: {
                id: true,
            },
        });

        if (
            existingEvent &&
            existingEvent.id !== excludeEventId
        ) {
            this.throwError(
                "Slug này đã tồn tại. Vui lòng chọn slug khác.",
                409
            );
        }
    }

    // Kiểm tra sơ đồ ghế có thuộc về ban tổ chức và còn trống hay không.
    async validateSeatMap(seatMapId, organizerId, excludeEventId = null) {
        if (
            seatMapId === null ||
            seatMapId === undefined ||
            seatMapId === ""
        ) {
            return null;
        }

        if (
            typeof seatMapId !== "string" ||
            !/^[a-fA-F0-9]{24}$/.test(seatMapId)
        ) {
            this.throwError("ID sơ đồ ghế không hợp lệ");
        }

        const seatMap = await prisma.seatMap.findUnique({
            where: {
                id: seatMapId,
            },
            include: {
                events: {
                    select: {
                        id: true,
                    },
                },
            },
        });

        if (!seatMap) {
            this.throwError("Sơ đồ ghế không tồn tại", 404);
        }

        if (seatMap.organizerId !== organizerId) {
            this.throwError(
                "Bạn không có quyền sử dụng sơ đồ ghế này",
                403
            );
        }

        if (seatMap.status === "ARCHIVED") {
            this.throwError(
                "Sơ đồ ghế đã lưu trữ, không thể gắn vào sự kiện"
            );
        }

        const attachedEvent = seatMap.events.find(
            (event) => event.id !== excludeEventId
        );

        if (attachedEvent) {
            this.throwError(
                "Sơ đồ ghế này đang được gắn cho một sự kiện khác",
                409
            );
        }

        return seatMap;
    }

    async getEventStats({ organizerId }) {
        this.validateOrganizer(organizerId);

        return getEventStatus({ organizerId });
    }

    async getEvents({
        organizerId,
        page = 1,
        pageSize: requestedPageSize,
        keyword = "",
        status = "",
        categoryId = "",
        approvedOnly = false,
    }) {
        this.validateOrganizer(organizerId);
        await syncEndedEvents();

        const currentPage = Math.max(1, Number(page) || 1);
        const pageSize = await resolvePageSize(requestedPageSize);
        const skip = (currentPage - 1) * pageSize;

        const searchKeyword =
            typeof keyword === "string" ? keyword.trim() : "";

        const where = { organizerId };

        // Chỉ sự kiện đã được duyệt mới dùng được cho check-in.
        // (Màn check-in gọi getEvents kèm approvedOnly=true.)
        if (approvedOnly) {
            where.status = "APPROVED";
        }

        if (searchKeyword) {
            where.OR = [
                {
                    name: {
                        contains: searchKeyword,
                        mode: "insensitive",
                    },
                },
                {
                    location: {
                        contains: searchKeyword,
                        mode: "insensitive",
                    },
                },
            ];
        }

        // approvedOnly là ràng buộc an toàn cho màn check-in: không được bị status ghi đè.
        if (status && !approvedOnly) {
            if (!isValidEventStatus(status)) {
                this.throwError("Trạng thái sự kiện không hợp lệ");
            }
            where.status = status;
        }

        if (categoryId) {
            where.categoryId = categoryId;
        }

        const [events, totalEvents] = await Promise.all([
            prisma.event.findMany({
                where,
                skip,
                take: pageSize,
                orderBy: {
                    createdAt: "desc",
                },
                include: {
                    _count: {
                        select: { sessions: true },
                    },
                    category: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                        },
                    },
                    seatMap: {
                        select: {
                            id: true,
                            name: true,
                            status: true,
                            _count: {
                                select: {
                                    zones: true,
                                },
                            },
                        },
                    },
                },
            }),

            prisma.event.count({ where }),
        ]);

        return {
            events,
            pagination: {
                currentPage,
                pageSize,
                totalEvents,
                totalPages: Math.ceil(totalEvents / pageSize),
            },
        };
    }

    async getEventDetail({ eventId, organizerId }) {
        this.validateOrganizer(organizerId);

        const event = await prisma.event.findFirst({
            where: {
                id: eventId,
                organizerId,
            },
            include: {
                category: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                    },
                },
                seatMap: {
                    include: {
                        zones: {
                            select: {
                                id: true,
                                name: true,
                                code: true,
                                color: true,
                                type: true,
                                capacity: true,
                                price: true,
                            },
                        },
                    },
                },
                ticketTypes: {
                    orderBy: { createdAt: "asc" },
                    select: {
                        id: true,
                        name: true,
                        price: true,
                        capacity: true,
                        soldQuantity: true,
                        saleStartAt: true,
                        saleEndAt: true,
                        status: true,
                        sessionId: true,
                        zoneId: true,
                        zone: {
                            select: {
                                id: true,
                                name: true,
                                code: true,
                                color: true,
                            },
                        },
                    },
                },
                sessions: {
                    orderBy: { startAt: "asc" },
                },
            },
        });

        if (!event) {
            this.throwError("Không tìm thấy sự kiện", 404);
        }

        return event;
    }

    async createEvent({
        organizerId,
        name,
        slug,
        description,
        thumbnailUrl,
        bannerUrl,
        categoryId,
        eventType,
        location,
        onlineMeetingUrl = null,
        saleStartAt,
        saleEndAt,
        maxTicketsPerOrder = null,
        seatSelectionMode = "AUTO",
        startAt,
        endAt,
        seatMapId,
        resaleEnabled,
        resaleEndAt,
        ticketTiers,
    }) {
        this.validateOrganizer(organizerId);
        this.validateMaxTicketsPerOrder(maxTicketsPerOrder);
        this.validateSeatSelectionMode(seatSelectionMode);

        if (typeof name !== "string" || !name.trim()) {
            this.throwError("Tên sự kiện không được để trống");
        }

        if (typeof location !== "string" || !location.trim()) {
            this.throwError("Địa điểm không được để trống");
        }

        if (eventType !== undefined) {
            this.validateEventType(eventType);
        }

        await this.validateCategory(categoryId);

        const eventSlug = slug?.trim() || generateSlug(name.trim());

        await this.validateSlug(eventSlug);

        const isOnline = this.isOnlineEvent({
            eventType: eventType ?? EventType.OFFLINE,
            location,
        });
        const publicLocation = isOnline
            ? (stripOnlineMeetingUrl(location) || "Trực tuyến")
            : location.trim();
        // Ưu tiên trường riêng; vẫn tương thích nếu BTC dán link vào ô location.
        const meetingUrl =
            extractOnlineMeetingUrl(onlineMeetingUrl) ||
            extractOnlineMeetingUrl(location);

        // Sự kiện trực tuyến bắt buộc có link tham gia để gửi trong vé/email.
        if (isOnline && !meetingUrl) {
            this.throwError(
                "Sự kiện trực tuyến cần link tham gia (Zoom/Meet/Teams...) để gửi kèm vé cho người mua"
            );
        }

        const seatMap = isOnline ? null : await this.validateSeatMap(
            seatMapId,
            organizerId
        );

        const startDate = this.parseDate(
            startAt,
            "Thời gian bắt đầu sự kiện"
        );

        const endDate = this.parseDate(
            endAt,
            "Thời gian kết thúc sự kiện"
        );

        if (startDate >= endDate) {
            this.throwError(
                "Thời gian kết thúc phải sau thời gian bắt đầu"
            );
        }

        const saleStartDate = saleStartAt
            ? this.parseDate(saleStartAt, "Thời gian mở bán")
            : null;

        const saleEndDate = saleEndAt
            ? this.parseDate(saleEndAt, "Thời gian kết thúc bán vé")
            : null;

        if (
            saleStartDate &&
            saleEndDate &&
            saleStartDate >= saleEndDate
        ) {
            this.throwError(
                "Thời gian kết thúc bán vé phải sau thời gian mở bán"
            );
        }

        const resaleConfig = this.validateResaleConfig(
            { resaleEnabled, resaleEndAt },
            { startAt: startDate, endAt: endDate }
        );

        // Chặn 2 sự kiện cùng địa điểm + khung giờ dù thuộc organizer khác nhau
        // và dùng 2 sơ đồ ghế khác id (cùng một nhà hát / cùng một sân khấu).
        await assertNoVenueTimeConflict({
            location: isOnline ? `Trực tuyến · ${publicLocation}` : publicLocation,
            startAt: startDate,
            endAt: endDate,
        });

        try {
            return await prisma.$transaction(async (tx) => {
                const event = await tx.event.create({
                    data: {
                        name: name.trim(),
                        slug: eventSlug,
                        description,
                        thumbnailUrl,
                        bannerUrl,
                        organizerId,
                        categoryId,
                        eventType,
                        location: publicLocation,
                        onlineMeetingUrl: isOnline ? meetingUrl : null,
                        saleStartAt: saleStartDate,
                        saleEndAt: saleEndDate,
                        maxTicketsPerOrder,
                        seatSelectionMode,
                        startAt: startDate,
                        endAt: endDate,
                        status: EventStatus.DRAFT,
                        seatMapId: seatMap ? seatMap.id : null,
                        ...resaleConfig,
                    },
                });

                await organizerZoneService.syncTicketTypesForEvent(tx, {
                    eventId: event.id,
                    seatMapId: event.seatMapId,
                    saleStartAt: event.saleStartAt,
                    saleEndAt: event.saleEndAt,
                });

                if (!event.seatMapId && ticketTiers) {
                    await this.syncGeneralTicketTypes(tx, {
                        eventId: event.id,
                        tiers: ticketTiers,
                        saleStartAt: event.saleStartAt,
                        saleEndAt: event.saleEndAt,
                    });
                }

                return tx.event.findUnique({
                    where: { id: event.id },
                    include: {
                        category: { select: { id: true, name: true, slug: true } },
                        seatMap: { select: { id: true, name: true, status: true } },
                    },
                });
            }, { maxWait: 10000, timeout: 20000 });
        } catch (error) {
            this.handlePrismaError(error);
        }
    }

    /**
     * BTC cập nhật riêng cấu hình bán lại vé (Resale) cho sự kiện.
     * Cho phép cả khi sự kiện đã được duyệt (khác với updateEvent chung).
     */
    async updateResaleConfig({
        eventId,
        organizerId,
        resaleEnabled,
        resaleEndAt,
    }) {
        this.validateOrganizer(organizerId);

        const event = await prisma.event.findFirst({
            where: { id: eventId, organizerId },
            select: {
                id: true,
                status: true,
                startAt: true,
                endAt: true,
                resaleEnabled: true,
                resaleEndAt: true,
            },
        });

        if (!event) {
            this.throwError("Không tìm thấy sự kiện", 404);
        }

        if (
            resaleEnabled === undefined &&
            resaleEndAt === undefined
        ) {
            this.throwError("Vui lòng cung cấp cấu hình bán lại vé");
        }

        const data = this.validateResaleConfig(
            { resaleEnabled, resaleEndAt },
            { startAt: event.startAt, endAt: event.endAt }
        );

        return prisma.event.update({
            where: { id: event.id },
            data,
            select: {
                id: true,
                resaleEnabled: true,
                resaleEndAt: true,
            },
        });
    }

    async updateEvent({
        eventId,
        organizerId,
        name,
        slug,
        description,
        thumbnailUrl,
        bannerUrl,
        categoryId,
        eventType,
        location,
        onlineMeetingUrl,
        saleStartAt,
        saleEndAt,
        maxTicketsPerOrder,
        seatSelectionMode,
        startAt,
        endAt,
        seatMapId,
        resaleEnabled,
        resaleEndAt,
        ticketTiers,
    }) {
        this.validateOrganizer(organizerId);
        const existingEvent = await prisma.event.findFirst({
            where: {
                id: eventId,
                organizerId,
            },
        });

        if (!existingEvent) {
            this.throwError("Không tìm thấy sự kiện", 404);
        }

        const editableStatuses = [
            EventStatus.DRAFT,
            EventStatus.REJECTED,
        ];

        if (!editableStatuses.includes(existingEvent.status)) {
            this.throwError(
                "Chỉ có thể chỉnh sửa sự kiện ở trạng thái bản nháp hoặc bị từ chối"
            );
        }

        const data = {};

        if (seatSelectionMode !== undefined) {
            this.validateSeatSelectionMode(seatSelectionMode);
            data.seatSelectionMode = seatSelectionMode;
        }

        if (maxTicketsPerOrder !== undefined) {
            this.validateMaxTicketsPerOrder(maxTicketsPerOrder);
            data.maxTicketsPerOrder = maxTicketsPerOrder;
        }

        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                this.throwError("Tên sự kiện không được để trống");
            }

            data.name = name.trim();
        }

        if (slug !== undefined) {
            data.slug = slug.trim();
        } else if (name !== undefined) {
            data.slug = generateSlug(name.trim());
        }

        if (data.slug !== undefined) {
            await this.validateSlug(data.slug, existingEvent.id);
        }

        if (description !== undefined) {
            data.description = description;
        }

        if (thumbnailUrl !== undefined) {
            data.thumbnailUrl = thumbnailUrl;
        }

        if (bannerUrl !== undefined) {
            data.bannerUrl = bannerUrl;
        }

        if (eventType !== undefined) {
            this.validateEventType(eventType);
            data.eventType = eventType;
        }

        if (location !== undefined) {
            if (typeof location !== "string" || !location.trim()) {
                this.throwError("Địa điểm không được để trống");
            }

            data.location = location.trim();
        }

        const finalEventType = eventType !== undefined
            ? eventType
            : existingEvent.eventType;
        const finalRawLocation = data.location ?? existingEvent.location;
        const finalIsOnline = this.isOnlineEvent({
            eventType: finalEventType,
            location: finalRawLocation,
        });
        data.location = finalIsOnline
            ? (stripOnlineMeetingUrl(finalRawLocation) || existingEvent.location || "Trực tuyến")
            : finalRawLocation;

        // Link tham gia: ưu tiên trường riêng mới gửi lên; nếu không gửi
        // (undefined) hoặc để trống thì GIỮ link cũ đã lưu, chỉ trích xuất
        // từ location khi BTC dán link vào ô địa điểm. Trước đây để trống
        // là ghi đè thành null nên email vé không có link.
        const incomingMeetingUrl = extractOnlineMeetingUrl(onlineMeetingUrl);
        const meetingUrlFromLocation = extractOnlineMeetingUrl(finalRawLocation);
        const finalMeetingUrl =
            incomingMeetingUrl ||
            meetingUrlFromLocation ||
            (finalIsOnline ? existingEvent.onlineMeetingUrl : null);

        if (finalIsOnline && !finalMeetingUrl) {
            this.throwError(
                "Sự kiện trực tuyến cần link tham gia (Zoom/Meet/Teams...) để gửi kèm vé cho người mua"
            );
        }

        if (
            onlineMeetingUrl !== undefined ||
            data.location !== finalRawLocation ||
            finalMeetingUrl !== (existingEvent.onlineMeetingUrl || null)
        ) {
            data.onlineMeetingUrl = finalIsOnline ? finalMeetingUrl : null;
        }

        if (categoryId !== undefined) {
            await this.validateCategory(categoryId);
            data.categoryId = categoryId;
        }

        // Gắn hoặc tháo sơ đồ ghế khỏi sự kiện.
        if (seatMapId !== undefined) {
            if (finalIsOnline || !seatMapId) {
                data.seatMapId = null;
            } else {
                const seatMap = await this.validateSeatMap(
                    seatMapId,
                    organizerId,
                    existingEvent.id
                );

                data.seatMapId = seatMap ? seatMap.id : null;
            }
        }

        if (saleStartAt !== undefined) {
            data.saleStartAt = saleStartAt
                ? this.parseDate(saleStartAt, "Thời gian mở bán")
                : null;
        }

        if (saleEndAt !== undefined) {
            data.saleEndAt = saleEndAt
                ? this.parseDate(
                    saleEndAt,
                    "Thời gian kết thúc bán vé"
                )
                : null;
        }

        if (startAt !== undefined) {
            data.startAt = this.parseDate(
                startAt,
                "Thời gian bắt đầu sự kiện"
            );
        }

        if (endAt !== undefined) {
            data.endAt = this.parseDate(
                endAt,
                "Thời gian kết thúc sự kiện"
            );
        }

        const finalStartAt = data.startAt ?? existingEvent.startAt;
        const finalEndAt = data.endAt ?? existingEvent.endAt;

        if (finalStartAt >= finalEndAt) {
            this.throwError(
                "Thời gian kết thúc phải sau thời gian bắt đầu"
            );
        }

        // Cấu hình resale: kiểm tra theo thời gian cuối cùng của sự kiện.
        if (
            resaleEnabled !== undefined ||
            resaleEndAt !== undefined
        ) {
            Object.assign(
                data,
                this.validateResaleConfig(
                    { resaleEnabled, resaleEndAt },
                    { startAt: finalStartAt, endAt: finalEndAt }
                )
            );
        }

        const sessionOutsideEventRange = await prisma.eventSession.findFirst({
            where: {
                eventId,
                OR: [
                    { startAt: { lt: finalStartAt } },
                    { endAt: { gt: finalEndAt } },
                ],
            },
            select: { id: true },
        });

        if (sessionOutsideEventRange) {
            this.throwError(
                "Không thể thu hẹp thời gian sự kiện vì có suất diễn nằm ngoài khoảng thời gian mới"
            );
        }

        const finalSaleStartAt =
            data.saleStartAt !== undefined
                ? data.saleStartAt
                : existingEvent.saleStartAt;

        const finalSaleEndAt =
            data.saleEndAt !== undefined
                ? data.saleEndAt
                : existingEvent.saleEndAt;

        if (
            finalSaleStartAt &&
            finalSaleEndAt &&
            finalSaleStartAt >= finalSaleEndAt
        ) {
            this.throwError(
                "Thời gian kết thúc bán vé phải sau thời gian mở bán"
            );
        }

        // Kiểm tra xung đột địa điểm + khung giờ khi đổi địa điểm hoặc lịch sự kiện.
        if (
            data.location !== undefined ||
            data.startAt !== undefined ||
            data.endAt !== undefined
        ) {
            await assertNoVenueTimeConflict({
                location: finalIsOnline
                    ? `Trực tuyến · ${data.location}`
                    : data.location ?? existingEvent.location,
                startAt: finalStartAt,
                endAt: finalEndAt,
                excludeEventId: existingEvent.id,
            });
        }

        try {
            return await prisma.$transaction(async (tx) => {
                const event = await tx.event.update({
                    where: { id: existingEvent.id },
                    data,
                });

                await organizerZoneService.syncTicketTypesForEvent(tx, {
                    eventId: event.id,
                    seatMapId: event.seatMapId,
                    saleStartAt: event.saleStartAt,
                    saleEndAt: event.saleEndAt,
                });

                // Hạng vé độc lập (sự kiện không gắn sơ đồ ghế)
                if (!event.seatMapId && ticketTiers !== undefined) {
                    await this.syncGeneralTicketTypes(tx, {
                        eventId: event.id,
                        tiers: ticketTiers,
                        saleStartAt: event.saleStartAt,
                        saleEndAt: event.saleEndAt,
                    });
                }

                return tx.event.findUnique({
                    where: { id: event.id },
                    include: {
                        category: { select: { id: true, name: true, slug: true } },
                        seatMap: { select: { id: true, name: true, status: true } },
                    },
                });
            }, { maxWait: 10000, timeout: 20000 });
        } catch (error) {
            this.handlePrismaError(error);
        }
    }

    validateTicketTiers(tiers) {
        if (!Array.isArray(tiers) || tiers.length === 0) {
            this.throwError("Vui lòng thêm ít nhất một hạng vé");
        }

        return tiers.map((tier) => {
            const name = String(tier?.name || "").trim();
            const price = Number(tier?.price);
            const capacity = Number(tier?.capacity);

            if (!name) this.throwError("Tên hạng vé không được để trống");
            if (!Number.isFinite(price) || price < 0) {
                this.throwError(`Giá vé của hạng "${name}" không hợp lệ`);
            }
            if (!Number.isInteger(capacity) || capacity < 1) {
                this.throwError(`Số lượng vé của hạng "${name}" phải ≥ 1`);
            }
            return { name, price, capacity };
        });
    }

    async syncGeneralTicketTypes(tx, { eventId, tiers, saleStartAt, saleEndAt }) {
        const normalized = this.validateTicketTiers(tiers);
        const existing = await tx.ticketType.findMany({
            where: { eventId, zoneId: null },
            include: {
                _count: { select: { tickets: true, orderItems: true } },
            },
        });
        const sessions = await tx.eventSession.findMany({ where: { eventId } });
        const sessionIds = [null, ...sessions.map((session) => session.id)];
        const names = new Set(normalized.map((tier) => tier.name.toLowerCase()));

        const stale = existing.filter(
            (item) =>
                !names.has(item.name.toLowerCase()) ||
                (item.sessionId && !sessions.some((s) => s.id === item.sessionId))
        );

        if (
            stale.some(
                (item) =>
                    item.soldQuantity > 0 ||
                    item._count.tickets > 0 ||
                    item._count.orderItems > 0
            )
        ) {
            this.throwError(
                "Không thể xóa hạng vé đã có đơn hàng hoặc vé",
                409
            );
        }

        if (stale.length > 0) {
            await tx.ticketType.deleteMany({
                where: { id: { in: stale.map((item) => item.id) } },
            });
        }

        for (const tier of normalized) {
            for (const sessionId of sessionIds) {
                const data = {
                    name: tier.name,
                    price: tier.price,
                    capacity: tier.capacity,
                    saleStartAt: saleStartAt ?? null,
                    saleEndAt: saleEndAt ?? null,
                };
                const found = existing.find(
                    (item) =>
                        item.name.toLowerCase() === tier.name.toLowerCase() &&
                        item.sessionId === sessionId
                );
                if (found) {
                    if (tier.capacity < found.soldQuantity) {
                        this.throwError(
                            `Số lượng hạng vé "${tier.name}" thấp hơn số vé đã bán`,
                            409
                        );
                    }
                    await tx.ticketType.update({
                        where: { id: found.id },
                        data,
                    });
                } else {
                    await tx.ticketType.create({
                        data: {
                            eventId,
                            zoneId: null,
                            ...(sessionId ? { sessionId } : {}),
                            ...data,
                        },
                    });
                }
            }
        }
    }

    async syncTicketTiers({ eventId, organizerId, tiers }) {
        const event = await prisma.event.findFirst({
            where: { id: eventId, organizerId },
            select: {
                id: true,
                seatMapId: true,
                saleStartAt: true,
                saleEndAt: true,
            },
        });
        if (!event) this.throwError("Không tìm thấy sự kiện", 404);
        if (event.seatMapId) {
            this.throwError(
                "Sự kiện đã gắn sơ đồ ghế; hạng vé được đồng bộ từ các khu vực"
            );
        }

        try {
            return await prisma.$transaction(async (tx) => {
                await this.syncGeneralTicketTypes(tx, {
                    eventId,
                    tiers,
                    saleStartAt: event.saleStartAt,
                    saleEndAt: event.saleEndAt,
                });
                return tx.ticketType.findMany({
                    where: { eventId, zoneId: null },
                    orderBy: { createdAt: "asc" },
                });
            });
        } catch (error) {
            this.handlePrismaError(error);
        }
    }

    async submitEvent({ eventId, organizerId }) {
        this.validateOrganizer(organizerId);

        const event = await prisma.event.findFirst({
            where: {
                id: eventId,
                organizerId,
            },
        });

        if (!event) {
            this.throwError("Không tìm thấy sự kiện", 404);
        }

        const submitableStatuses = [EventStatus.DRAFT, EventStatus.REJECTED];

        if (!submitableStatuses.includes(event.status)) {
            this.throwError(
                "Chỉ có thể gửi duyệt sự kiện ở trạng thái bản nháp hoặc bị từ chối"
            );
        }

        if (
            !event.name ||
            !event.slug ||
            !event.location ||
            !event.categoryId ||
            !event.startAt ||
            !event.endAt
        ) {
            this.throwError(
                "Vui lòng hoàn thiện thông tin sự kiện trước khi gửi duyệt"
            );
        }

        if (event.startAt >= event.endAt) {
            this.throwError("Thời gian sự kiện không hợp lệ");
        }

        // Kiểm tra lại tại thời điểm gửi duyệt (sự kiện khác có thể đã được tạo/gửi sau lúc lưu nháp).
        await assertNoVenueTimeConflict({
            location: event.location,
            startAt: event.startAt,
            endAt: event.endAt,
            excludeEventId: event.id,
        });

        if (event.seatMapId) {
            await prisma.seatMap.updateMany({
                where: {
                    id: event.seatMapId,
                    status: {
                        not: "ARCHIVED",
                    },
                },
                data: {
                    status: "DRAFT",
                },
            });
        }

        const updated = await prisma.event.update({
            where: {
                id: event.id,
            },
            data: {
                status: EventStatus.PENDING,
                rejectReason: null,
                reviewedAt: null,
            },
            include: {
                category: { select: { id: true, name: true, slug: true } },
                seatMap: { select: { id: true, name: true, status: true } },
            },
        });

        // Thông báo cho quản trị viên có sự kiện mới chờ duyệt.
        // Lỗi thông báo không được làm fail luồng gửi duyệt.
        await this._notifyAdminsEventSubmitted({
            eventId: updated.id,
            eventName: updated.name,
            organizerId,
        });

        return updated;
    }

    /**
     * Thông báo cho quản trị viên về sự kiện mới được gửi duyệt.
     * @private
     */
    async _notifyAdminsEventSubmitted({ eventId, eventName, organizerId }) {
        try {
            const notificationService = require("../notification/notification.service");

            await notificationService.notify({
                type: "EVENT_SUBMITTED",
                target: "ADMIN",
                title: "Có sự kiện mới chờ duyệt",
                body: `Sự kiện "${eventName}" vừa được gửi duyệt và đang chờ quản trị viên phê duyệt.`,
                link: "/admin/events",
                metadata: { eventId, eventName, organizerId },
            });
        } catch (error) {
            console.error(
                "[Notification] Gửi thông báo sự kiện mới lỗi:",
                error.code || error.name || error.message
            );
        }
    }

    async deleteEvent({ eventId, organizerId }) {
        this.validateOrganizer(organizerId);

        const result = await prisma.event.deleteMany({
            where: {
                id: eventId,
                organizerId,
                status: {
                    in: [EventStatus.DRAFT, EventStatus.REJECTED],
                },
            },
        });

        if (result.count === 0) {
            this.throwError(
                "Không tìm thấy sự kiện hoặc bạn không có quyền xóa sự kiện này",
                404
            );
        }

        return {
            message: "Xóa sự kiện thành công",
        };
    }
}

module.exports = new OrganizerEventService();