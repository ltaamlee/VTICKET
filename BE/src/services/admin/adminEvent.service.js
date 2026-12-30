const prisma = require("../../config/prisma");
const { EventStatus, isValidEventStatus, getEventStatus, syncEndedEvents } = require("../../shared/eventStatus");
const notificationService = require("../notification/notification.service");
const BaseService = require("../public/base.service");
const { resolvePageSize } = require("../../shared/pageSize");
const { assertNoVenueTimeConflict } = require("../../shared/venueConflict");

const notDraft = {
    status: {
        not: EventStatus.DRAFT,
    },
};

class AdminEventService extends BaseService {

    async getEventStats() {
        return getEventStatus();
    }

    async getEvents({
        page = 1,
        pageSize: requestedPageSize,
        keyword = "",
        status = "",
        categoryId = "",
        organizerId = "",
    } = {}) {
        await syncEndedEvents();
        const currentPage = Math.max(1, Number(page) || 1);
        const pageSize = await resolvePageSize(requestedPageSize);
        const skip = (currentPage - 1) * pageSize;

        const searchKeyword =
            typeof keyword === "string" ? keyword.trim() : "";

        const searchStatus =
            typeof status === "string"
                ? status.trim().toUpperCase()
                : "";

        const where = { ...notDraft };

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
                {
                    organizer: {
                        is: {
                            email: {
                                contains: searchKeyword,
                                mode: "insensitive",
                            },
                        },
                    },
                },
            ];
        }

        if (searchStatus) {
            const allowedStatuses = [
                EventStatus.PENDING,
                EventStatus.APPROVED,
                EventStatus.REJECTED,
                EventStatus.CANCELLED,
                EventStatus.ENDED,
                EventStatus.SUSPENDED,
            ];

            if (!isValidEventStatus(searchStatus, allowedStatuses)) {
                this.throwError("Trạng thái sự kiện không hợp lệ");
            }

            where.status = searchStatus;
        }

        if (categoryId) {
            if (!/^[a-fA-F0-9]{24}$/.test(categoryId)) {
                this.throwError("ID danh mục không hợp lệ");
            }

            where.categoryId = categoryId;
        }

        if (organizerId) {
            if (!/^[a-fA-F0-9]{24}$/.test(organizerId)) {
                this.throwError("ID ban tổ chức không hợp lệ");
            }

            where.organizerId = organizerId;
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
                    category: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                        },
                    },
                    organizer: {
                        select: {
                            id: true,
                            email: true,
                            username: true,
                            profile: {
                                select: {
                                    fullName: true,
                                    avatar: true,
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
                    _count: {
                        select: {
                            posts: true,
                        },
                    },
                },
            }),

            prisma.event.count({ where }),
        ]);

        return {
            events: events.map((event) => ({
                id: event.id,
                name: event.name,
                description: event.description,
                thumbnailUrl: event.thumbnailUrl,
                bannerUrl: event.bannerUrl,
                location: event.location,
                status: event.status,
                startAt: event.startAt,
                endAt: event.endAt,
                saleStartAt: event.saleStartAt,
                saleEndAt: event.saleEndAt,
                reviewedAt: event.reviewedAt,
                rejectReason: event.rejectReason,
                category: event.category,
                organizer: event.organizer,
                seatMapId: event.seatMapId,
                seatMap: event.seatMap,
                postCount: event._count.posts,
                createdAt: event.createdAt,
                updatedAt: event.updatedAt,
            })),

            pagination: {
                currentPage,
                pageSize,
                totalEvents,
                totalPages: Math.ceil(totalEvents / pageSize),
            },
        };
    }

    async getEventDetail({ eventId }) {
        await this.findEvent(eventId);

        const event = await prisma.event.findUnique({
            where: {
                id: eventId,
            },
            include: {
                category: true,

                organizer: {
                    select: {
                        id: true,
                        email: true,
                        username: true,
                        status: true,
                        profile: true,
                        organizerProfile: true,
                    },
                },

                seatMap: {
                    include: {
                        // Cần đủ thông tin để Admin vẽ lại sơ đồ
                        // (hình dạng, toạ độ, xoay, lật gương, lỗ...).
                        zones: {
                            orderBy: [
                                { zIndex: "asc" },
                                { name: "asc" },
                            ],
                            select: {
                                id: true,
                                name: true,
                                code: true,
                                color: true,
                                type: true,
                                shape: true,
                                capacity: true,
                                price: true,
                                rowCount: true,
                                seatPerRow: true,
                                posX: true,
                                posY: true,
                                width: true,
                                height: true,
                                rotation: true,
                                level: true,
                                zIndex: true,
                                points: true,
                                holes: true,
                                flipX: true,
                                flipY: true,
                                isLocked: true,
                                removedSeats: true,
                                blockedSeats: true,
                                seatNumbering: true,
                                seats: {
                                    select: {
                                        id: true,
                                        rowLabel: true,
                                        seatNumber: true,
                                        status: true,
                                        order: true,
                                    },
                                },
                            },
                        },
                        _count: {
                            select: {
                                zones: true,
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

                _count: {
                    select: {
                        posts: true,
                    },
                },

                sessions: {
                    orderBy: { startAt: "asc" },
                },
            },
        });

        return {
            ...event,

            postCount: event._count.posts,
        };
    }

    async getSeatMapDetail({ seatMapId }) {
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
                zones: {
                    orderBy: [
                        { zIndex: "asc" },
                        { name: "asc" },
                    ],
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        color: true,
                        type: true,
                        shape: true,
                        capacity: true,
                        price: true,
                        rowCount: true,
                        seatPerRow: true,
                        posX: true,
                        posY: true,
                        width: true,
                        height: true,
                        rotation: true,
                        level: true,
                        zIndex: true,
                        points: true,
                        holes: true,
                        flipX: true,
                        flipY: true,
                        isLocked: true,
                        removedSeats: true,
                        blockedSeats: true,
                        seatNumbering: true,
                        seats: {
                            select: {
                                id: true,
                                rowLabel: true,
                                seatNumber: true,
                                status: true,
                                order: true,
                            },
                        },
                    },
                },
                events: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                    },
                },
            },
        });

        if (!seatMap) {
            this.throwError("Không tìm thấy sơ đồ ghế", 404);
        }

        return {
            ...seatMap,
            event: seatMap.events[0] || null,
        };
    }

    async findEvent(eventId) {
        if (
            typeof eventId !== "string" ||
            !/^[a-fA-F0-9]{24}$/.test(eventId)
        ) {
            this.throwError("ID sự kiện không hợp lệ");
        }

        const event = await prisma.event.findUnique({
            where: {
                id: eventId,
            },
        });

        if (!event) {
            this.throwError("Không tìm thấy sự kiện", 404);
        }

        return event;
    }

    /**
     * Gửi thông báo realtime về thay đổi trạng thái sự kiện tới ban tổ chức.
     * Lỗi thông báo không được làm fail luồng quản lý sự kiện.
     * @private
     */
    async _notifyEventStatus({ type, event, title, body, link, status }) {
        try {
            if (!event?.organizerId) return;

            await notificationService.notify({
                type,
                userId: event.organizerId,
                title,
                body,
                link,
                metadata: {
                    eventId: event.id,
                    eventName: event.name,
                    // `status` là trạng thái MỚI sau khi cập nhật.
                    status: status || event.status,
                },
            });
        } catch (error) {
            console.error(
                "[Notification] Gửi thông báo trạng thái sự kiện lỗi:",
                error.code || error.name || error.message
            );
        }
    }

    async syncSeatMapStatus({ seatMapId, status }) {
        if (!seatMapId) return;

        const seatMap = await prisma.seatMap.findUnique({
            where: { id: seatMapId },
            select: { id: true, status: true },
        });

        if (!seatMap) return;

        // Đã lưu trữ thì giữ nguyên trạng thái.
        if (seatMap.status === "ARCHIVED") return;

        const nextStatus = status === EventStatus.APPROVED ? "READY" : "DRAFT";

        if (seatMap.status === nextStatus) return;

        await prisma.seatMap.update({
            where: { id: seatMapId },
            data: { status: nextStatus },
        });
    }

    async approveEvent({ eventId }) {
        const event = await this.findEvent(eventId);

        if (event.status !== EventStatus.PENDING) {
            this.throwError(
                "Chỉ có thể duyệt sự kiện đang chờ duyệt"
            );
        }

        if (event.endAt <= new Date()) {
            this.throwError(
                "Không thể duyệt sự kiện đã quá thời gian kết thúc"
            );
        }

        // Chặn duyệt nếu địa điểm + khung giờ đang bị sự kiện khác chiếm (kể cả organizer khác).
        await assertNoVenueTimeConflict({
            location: event.location,
            startAt: event.startAt,
            endAt: event.endAt,
            excludeEventId: event.id,
        });

        const updated = await prisma.event.update({
            where: {
                id: eventId,
            },
            data: {
                status: EventStatus.APPROVED,
                reviewedAt: new Date(),
                rejectReason: null,
            },
        });

        await this.syncSeatMapStatus({
            seatMapId: event.seatMapId,
            status: "APPROVED",
        });

        await this._notifyEventStatus({
            type: "EVENT_APPROVED",
            event,
            status: updated.status,
            title: "Sự kiện của bạn đã được duyệt",
            body: `Sự kiện "${event.name}" đã được quản trị viên phê duyệt. Khách hàng đã có thể đặt vé.`,
            link: "/organizer/events",
        });

        return updated;
    }

    async rejectEvent({ eventId, reason }) {
        const event = await this.findEvent(eventId);

        if (event.status !== EventStatus.PENDING) {
            this.throwError(
                "Chỉ có thể từ chối sự kiện đang chờ duyệt"
            );
        }

        if (typeof reason !== "string" || !reason.trim()) {
            this.throwError("Vui lòng nhập lý do từ chối");
        }

        const updated = await prisma.event.update({
            where: {
                id: eventId,
            },
            data: {
                status: "REJECTED",
                reviewedAt: new Date(),
                rejectReason: reason.trim(),
            },
        });

        await this.syncSeatMapStatus({
            seatMapId: event.seatMapId,
            status: "REJECTED",
        });

        await this._notifyEventStatus({
            type: "EVENT_REJECTED",
            event,
            status: updated.status,
            title: "Sự kiện của bạn đã bị từ chối",
            body: `Sự kiện "${event.name}" đã bị từ chối. Lý do: ${reason.trim()}`,
            link: "/organizer/events",
        });

        return updated;
    }

    async suspendEvent({ eventId }) {
        const event = await this.findEvent(eventId);

        if (event.status !== EventStatus.APPROVED) {
            this.throwError(
                "Chỉ có thể khóa sự kiện đã được duyệt"
            );
        }

        const updated = await prisma.event.update({
            where: {
                id: eventId,
            },
            data: {
                status: "SUSPENDED",
            },
        });

        // Khoá sự kiện -> sơ đồ về bản nháp (không bán vé nữa).
        await this.syncSeatMapStatus({
            seatMapId: event.seatMapId,
            status: "SUSPENDED",
        });

        await this._notifyEventStatus({
            type: "EVENT_UPDATE",
            event,
            status: updated.status,
            title: "Sự kiện của bạn đã bị khóa",
            body: `Sự kiện "${event.name}" đã bị tạm khóa và không còn nhận bán vé.`,
            link: "/organizer/events",
        });

        return updated;
    }

    async restoreEvent({ eventId }) {
        const event = await this.findEvent(eventId);

        if (event.status !== EventStatus.SUSPENDED) {
            this.throwError(
                "Chỉ có thể mở khóa sự kiện đang bị khóa"
            );
        }

        // Chặn mở khoá nếu trong lúc bị khoá đã có sự kiện khác chiếm địa điểm + khung giờ này.
        await assertNoVenueTimeConflict({
            location: event.location,
            startAt: event.startAt,
            endAt: event.endAt,
            excludeEventId: event.id,
        });

        const updated = await prisma.event.update({
            where: {
                id: eventId,
            },
            data: {
                status: EventStatus.APPROVED,
            },
        });

        // Mở khoá -> sơ đồ sẵn sàng trở lại.
        await this.syncSeatMapStatus({
            seatMapId: event.seatMapId,
            status: "APPROVED",
        });

        await this._notifyEventStatus({
            type: "EVENT_UPDATE",
            event,
            status: updated.status,
            title: "Sự kiện của bạn đã được mở khóa",
            body: `Sự kiện "${event.name}" đã được mở khóa và có thể nhận bán vé trở lại.`,
            link: "/organizer/events",
        });

        return updated;
    }

    async cancelEvent({ eventId }) {
        const event = await this.findEvent(eventId);

        if (
            event.status === EventStatus.CANCELLED ||
            event.status === EventStatus.ENDED
        ) {
            this.throwError(
                "Không thể hủy sự kiện đã bị hủy hoặc đã kết thúc"
            );
        }

        const updated = await prisma.event.update({
            where: {
                id: eventId,
            },
            data: {
                status: EventStatus.CANCELLED,
            },
        });

        // Huỷ sự kiện -> sơ đồ về bản nháp.
        await this.syncSeatMapStatus({
            seatMapId: event.seatMapId,
            status: "CANCELLED",
        });

        await this._notifyEventStatus({
            type: "EVENT_UPDATE",
            event,
            status: updated.status,
            title: "Sự kiện của bạn đã bị huỷ",
            body: `Sự kiện "${event.name}" đã bị huỷ.`,
            link: "/organizer/events",
        });

        return updated;
    }
}

module.exports = new AdminEventService();