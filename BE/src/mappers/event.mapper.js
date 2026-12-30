/**
 * EventMapper - Chịu trách nhiệm chuyển đổi và định dạng Entity Event từ DB sang DTO Response
 * Tuân thủ cấu trúc thư mục mappers/ của dự án (tương tự user.mapper.js, organizerRequest.mapper.js)
 */
const { stripOnlineMeetingUrl } = require("../shared/onlineMeeting");

class EventMapper {
    static getEventTicketTypes(event) {
        return (event.ticketTypes || []).filter(
            (ticketType) => !ticketType.sessionId
        );
    }

    /**
     * Tính toán khoảng giá vé từ danh sách TicketType của sự kiện
     * @param {Array} ticketTypes 
     * @returns {{ minPrice: number, maxPrice: number, isFree: boolean }}
     */
    static calculatePriceRange(ticketTypes = []) {
        if (!Array.isArray(ticketTypes) || ticketTypes.length === 0) {
            return {
                minPrice: 0,
                maxPrice: 0,
                isFree: true,
            };
        }

        const validPrices = ticketTypes
            .map((t) => Number(t.price))
            .filter((p) => !Number.isNaN(p));

        if (validPrices.length === 0) {
            return {
                minPrice: 0,
                maxPrice: 0,
                isFree: true,
            };
        }

        const minPrice = Math.min(...validPrices);
        const maxPrice = Math.max(...validPrices);

        return {
            minPrice,
            maxPrice,
            isFree: maxPrice === 0,
        };
    }

    /**
     * Xác định trạng thái bán vé của sự kiện
     * @param {Object} event 
     * @param {Array} ticketTypes 
     * @returns {"UPCOMING" | "SELLING" | "SOLD_OUT" | "ENDED"}
     */
    static determineTicketStatus(event, ticketTypes = []) {
        const now = new Date();

        // 1. Kiểm tra nếu sự kiện đã kết thúc
        if (event.endAt && new Date(event.endAt) < now) {
            return "ENDED";
        }

        // 2. Kiểm tra thời gian bán vé
        if (event.saleEndAt && new Date(event.saleEndAt) < now) {
            return "ENDED";
        }

        if (!event.saleStartAt) {
            return "UNANNOUNCED";
        }

        if (event.saleStartAt && new Date(event.saleStartAt) > now) {
            return "UPCOMING";
        }

        // 3. Kiểm tra số lượng vé còn lại
        if (Array.isArray(ticketTypes) && ticketTypes.length > 0) {
            const hasAvailableTickets = ticketTypes.some((t) => {
                const capacity = Number(t.capacity) || 0;
                const sold = Number(t.soldQuantity) || 0;
                const isActive = !t.status || t.status === "ACTIVE";
                return isActive && capacity - sold > 0;
            });

            if (!hasAvailableTickets) {
                return "SOLD_OUT";
            }
        }

        return "SELLING";
    }

    /**
     * Format thông tin tóm tắt của 1 sự kiện (dùng cho danh sách, thẻ sự kiện)
     * @param {Object} event 
     * @returns {Object} Event Summary DTO
     */
    static toEventSummaryResponse(event) {
        if (!event) return null;

        const ticketTypes = this.getEventTicketTypes(event);
        const priceRange = this.calculatePriceRange(ticketTypes);
        const sessionTicketTypes = (event.ticketTypes || []).filter((ticket) => ticket.sessionId);
        const ticketStatus = this.determineTicketStatus(event, sessionTicketTypes.length ? sessionTicketTypes : ticketTypes);
        const organizerProfile = event.organizer?.organizerProfile;

        return {
            id: event.id,
            name: event.name,
            slug: event.slug,
            thumbnailUrl: event.thumbnailUrl || null,
            bannerUrl: event.bannerUrl || null,
            location: stripOnlineMeetingUrl(event.location) || event.location,
            eventType: event.eventType || "OFFLINE",
            startAt: event.startAt,
            endAt: event.endAt,
            saleStartAt: event.saleStartAt,
            saleEndAt: event.saleEndAt,
            maxTicketsPerOrder: event.maxTicketsPerOrder,
            seatSelectionMode: event.seatSelectionMode || "AUTO",
            status: event.status,
            category: event.category
                ? {
                      id: event.category.id,
                      name: event.category.name,
                      slug: event.category.slug,
                  }
                : null,
            organizer: {
                id: event.organizerId,
                name:
                    organizerProfile?.organizationName ||
                    event.organizer?.profile?.fullName ||
                    event.organizer?.username ||
                    "Ban tổ chức",
                fullName: event.organizer?.profile?.fullName || null,
                logo: organizerProfile?.logo || null,
                isVerified: Boolean(organizerProfile?.isVerified),
            },
            priceRange,
            ticketStatus,
            createdAt: event.createdAt,
        };
    }

    /**
     * Format danh sách sự kiện có phân trang
     * @param {Array} events 
     * @param {Object} pagination 
     * @returns {Object}
     */
    static toEventListResponse(events = [], pagination = {}) {
        return {
            events: events.map((e) => this.toEventSummaryResponse(e)),
            pagination,
        };
    }

    /**
     * Format chi tiết toàn diện của sự kiện (dùng cho trang chi tiết /events/:slug)
     * @param {Object} event 
     * @returns {Object} Event Detail DTO
     */
    static toEventDetailResponse(event) {
        if (!event) return null;

        const summary = this.toEventSummaryResponse(event);
        const organizerProfile = event.organizer?.organizerProfile;

        const formatTicket = (ticket) => {
            const capacity = Number(ticket.capacity) || 0;
            const soldQuantity = Number(ticket.soldQuantity) || 0;
            const remainingQuantity = Math.max(0, capacity - soldQuantity);

            return {
                id: ticket.id,
                name: ticket.name,
                price: ticket.price,
                isSoldOut: remainingQuantity <= 0,
                remainingQuantity,
                saleStartAt: ticket.saleStartAt,
                saleEndAt: ticket.saleEndAt,
                status: ticket.status,
                zoneId: ticket.zoneId || null,
                zone: ticket.zone
                    ? {
                          id: ticket.zone.id,
                          name: ticket.zone.name,
                          code: ticket.zone.code || null,
                          color: ticket.zone.color,
                          type: ticket.zone.type,
                      }
                    : null,
            };
        };
        const formattedTicketTypes = this.getEventTicketTypes(event).map(formatTicket);

        const formattedSeatMap = event.seatMap
            ? {
                id: event.seatMap.id,
                name: event.seatMap.name,
                canvasWidth: event.seatMap.canvasWidth,
                canvasHeight: event.seatMap.canvasHeight,
                zones: (event.seatMap.zones || []).map((zone) => {
                    const isStage = zone.type === "STAGE";
                    const removedSeats = Array.isArray(zone.removedSeats)
                        ? zone.removedSeats
                        : [];
                    const blockedSeats = Array.isArray(zone.blockedSeats)
                        ? zone.blockedSeats
                        : [];

                    return {
                        id: zone.id,
                        name: zone.name,
                        code: zone.code,
                        color: zone.color,
                        type: zone.type,
                        ...(isStage ? {} : { price: zone.price }),                        shape: zone.shape,
                        rowCount: zone.rowCount,
                        seatPerRow: zone.seatPerRow,
                        removedSeats,
                        blockedSeats,
                        posX: zone.posX,
                        posY: zone.posY,
                        width: zone.width,
                        height: zone.height,
                        rotation: zone.rotation,
                        points: zone.points,
                        holes: zone.holes,
                        level: zone.level,
                        zIndex: zone.zIndex,
                        flipX: zone.flipX,
                        flipY: zone.flipY,
                        isLocked: zone.isLocked,
                    };
                }),
            }
            : null;

        const formattedSessions = (event.sessions || []).map((session) => ({
            id: session.id,
            startAt: session.startAt,
            endAt: session.endAt,
            saleStartAt: session.saleStartAt,
            saleEndAt: session.saleEndAt,
            ticketTypes: (event.ticketTypes || []).filter((ticket) => ticket.sessionId === session.id).map(formatTicket),
            ticketStatus: ["UNANNOUNCED", "UPCOMING", "ENDED"].includes(summary.ticketStatus)
                ? summary.ticketStatus
                : this.determineTicketStatus(
                    { ...event, ...session, saleStartAt: session.saleStartAt || event.saleStartAt, saleEndAt: session.saleEndAt || event.saleEndAt },
                    (event.ticketTypes || []).filter((ticket) => ticket.sessionId === session.id)
                ),
        }));

        return {
            ...summary,
            description: event.description || "",
            contactEmail: event.contactEmail || organizerProfile?.contactEmail || null,
            contactPhone: event.contactPhone || organizerProfile?.contactPhone || null,
            submittedAt: event.submittedAt,
            reviewedAt: event.reviewedAt,
            publishedAt: event.publishedAt,
            organizer: {
                ...summary.organizer,
                email: organizerProfile?.contactEmail || event.organizer?.email || null,
                phone: organizerProfile?.contactPhone || null,
                address: organizerProfile?.address || null,
                website: organizerProfile?.website || null,
                description: organizerProfile?.description || null,
                banner: organizerProfile?.banner || null,
            },
            ticketTypes: formattedTicketTypes,
            sessions: formattedSessions,
            seatMap: formattedSeatMap,
        };
    }
}

module.exports = EventMapper;

