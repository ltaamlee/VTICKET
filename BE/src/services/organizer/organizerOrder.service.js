const prisma = require("../../config/prisma");
const BaseService = require("../public/base.service");
const { resolvePageSize } = require("../../shared/pageSize");
const { parseDateRange } = require("../../utils/dateRange");

const { ORDER_STATUSES, PAYMENT_STATUSES } = require("../../shared/constants");
const { isObjectId } = require("../../utils/objectId");

class OrganizerOrderService extends BaseService {
    validateId(id, label = "ID") {
        if (typeof id !== "string" || !isObjectId(id)) {
            this.throwError(`${label} không hợp lệ`);
        }
    }

    async findOwnedEvent({ eventId, organizerId }) {
        if (!organizerId) this.throwError("Không xác định được Ban tổ chức", 401);
        this.validateId(eventId, "ID sự kiện");

        const event = await prisma.event.findFirst({
            where: { id: eventId, organizerId },
            select: { id: true, name: true },
        });
        if (!event) this.throwError("Không tìm thấy sự kiện", 404);
        return event;
    }

    buildWhere({ organizerId, keyword, orderStatus, paymentStatus, fromDate, toDate, eventId }) {
        const where = {
            orderItems: {
                some: {
                    ticketType: {
                        event: { organizerId },
                        ...(eventId ? { eventId } : {}),
                    },
                },
            },
        };

        if (orderStatus && ORDER_STATUSES.includes(orderStatus)) {
            where.status = orderStatus;
        }

        if (paymentStatus && PAYMENT_STATUSES.includes(paymentStatus)) {
            where.payments = { some: { status: paymentStatus } };
        }

        const range = parseDateRange(fromDate, toDate, 30);
        if (range?.rangeStart && range?.rangeEnd) {
            where.createdAt = {
                gte: range.rangeStart,
                lte: range.rangeEnd,
            };
        }

        if (keyword) {
            const search = { contains: keyword, mode: "insensitive" };
            where.OR = [
                { orderCode: search },
                { user: { username: search } },
                { user: { email: search } },
                { user: { profile: { fullName: search } } },
                { orderItems: { some: { ticketType: { event: { name: search } } } } },
            ];
        }

        return where;
    }

    summarizeOrder(order) {
        const payments = order.payments || [];
        const latestPayment = payments[0] || null;
        const tickets = order.orderItems.flatMap((item) => item.tickets || []);

        return {
            id: order.id,
            orderCode: order.orderCode,
            orderStatus: order.status,
            paymentStatus: latestPayment?.status || null,
            paymentMethod: latestPayment?.method || null,
            paidAt: latestPayment?.paidAt || null,
            totalAmount: order.totalAmount,
            createdAt: order.createdAt,
            expiresAt: order.expiresAt,
            buyer: {
                id: order.user?.id,
                fullName: order.user?.profile?.fullName || null,
                username: order.user?.username || null,
                email: order.user?.email || null,
            },
            events: Array.from(
                new Map(
                    order.orderItems
                        .filter((item) => item.ticketType?.event)
                        .map((item) => [item.ticketType.event.id, {
                            id: item.ticketType.event.id,
                            name: item.ticketType.event.name,
                        }])
                ).values()
            ),
            ticketCount: tickets.length,
            ticketStatuses: tickets.reduce((acc, ticket) => {
                acc[ticket.status] = (acc[ticket.status] || 0) + 1;
                return acc;
            }, {}),
        };
    }

    async getOrders({
        organizerId,
        page = 1,
        pageSize,
        keyword = "",
        orderStatus = "",
        paymentStatus = "",
        fromDate = "",
        toDate = "",
        eventId = "",
    }) {
        if (!organizerId) this.throwError("Không xác định được Ban tổ chức", 401);
        if (eventId) this.validateId(eventId, "ID sự kiện");

        const size = await resolvePageSize(pageSize, 10);
        const currentPage = Math.max(1, Number(page) || 1);
        const where = this.buildWhere({
            organizerId,
            keyword,
            orderStatus,
            paymentStatus,
            fromDate,
            toDate,
            eventId,
        });

        const [orders, total] = await Promise.all([
            prisma.order.findMany({
                where,
                skip: (currentPage - 1) * size,
                take: size,
                orderBy: { createdAt: "desc" },
                select: {
                    id: true,
                    orderCode: true,
                    status: true,
                    totalAmount: true,
                    createdAt: true,
                    expiresAt: true,
                    user: {
                        select: {
                            id: true,
                            username: true,
                            email: true,
                            profile: { select: { fullName: true } },
                        },
                    },
                    payments: {
                        select: {
                            id: true,
                            status: true,
                            method: true,
                            amount: true,
                            paidAt: true,
                        },
                        orderBy: { createdAt: "desc" },
                        take: 1,
                    },
                    orderItems: {
                        select: {
                            id: true,
                            quantity: true,
                            unitPrice: true,
                            subtotal: true,
                            ticketType: {
                                select: {
                                    id: true,
                                    name: true,
                                    event: { select: { id: true, name: true } },
                                },
                            },
                            tickets: {
                                select: { id: true, status: true, ticketCode: true },
                            },
                        },
                    },
                },
            }),
            prisma.order.count({ where }),
        ]);

        return {
            orders: orders.map((order) => this.summarizeOrder(order)),
            pagination: {
                currentPage,
                pageSize: size,
                total,
                totalPages: Math.ceil(total / size),
            },
        };
    }

    async getOrderDetail({ organizerId, orderId }) {
        if (!organizerId) this.throwError("Không xác định được Ban tổ chức", 401);
        this.validateId(orderId, "ID đơn hàng");

        const order = await prisma.order.findFirst({
            where: {
                id: orderId,
                orderItems: {
                    some: { ticketType: { event: { organizerId } } },
                },
            },
            select: {
                id: true,
                orderCode: true,
                status: true,
                totalAmount: true,
                createdAt: true,
                updatedAt: true,
                expiresAt: true,
                user: {
                    select: {
                        id: true,
                        username: true,
                        email: true,
                        profile: { select: { fullName: true, phone: true } },
                    },
                },
                payments: {
                    select: {
                        id: true,
                        transactionCode: true,
                        amount: true,
                        method: true,
                        status: true,
                        paidAt: true,
                        createdAt: true,
                    },
                    orderBy: { createdAt: "desc" },
                },
                orderItems: {
                    select: {
                        id: true,
                        quantity: true,
                        unitPrice: true,
                        subtotal: true,
                        ticketType: {
                            select: {
                                id: true,
                                name: true,
                                price: true,
                                event: { select: { id: true, name: true, organizerId: true } },
                            },
                        },
                        tickets: {
                            select: {
                                id: true,
                                ticketCode: true,
                                status: true,
                                issuedAt: true,
                                checkInAt: true,
                                resale: {
                                    select: {
                                        id: true,
                                        status: true,
                                        price: true,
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
                    },
                },
            },
        });

        if (!order) this.throwError("Không tìm thấy đơn hàng", 404);

        // Chỉ trả vé thuộc sự kiện của organizer hiện tại, dù đơn có chung nhiều sự kiện.
        const scopedItems = order.orderItems.filter(
            (item) => item.ticketType?.event?.organizerId === organizerId
        );
        const events = Array.from(
            new Map(
                scopedItems.map((item) => [item.ticketType.event.id, {
                    id: item.ticketType.event.id,
                    name: item.ticketType.event.name,
                }])
            ).values()
        );
        const tickets = scopedItems.flatMap((item) =>
            (item.tickets || []).map((ticket) => ({
                ...ticket,
                ticketType: item.ticketType.name,
                event: item.ticketType.event.name,
            }))
        );

        return {
            ...this.summarizeOrder(order),
            events,
            items: scopedItems.map((item) => ({
                id: item.id,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                subtotal: item.subtotal,
                ticketType: item.ticketType.name,
                event: item.ticketType.event.name,
            })),
            tickets,
            payments: (order.payments || []).map((payment) => ({
                id: payment.id,
                transactionCode: payment.transactionCode,
                amount: payment.amount,
                method: payment.method,
                status: payment.status,
                paidAt: payment.paidAt,
                createdAt: payment.createdAt,
            })),
            buyer: {
                ...this.summarizeOrder(order).buyer,
                phone: order.user?.profile?.phone || null,
            },
        };
    }
}

module.exports = new OrganizerOrderService();
