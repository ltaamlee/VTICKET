const prisma = require("../../config/prisma");
const BaseService = require("../public/base.service");
const { resolvePageSize } = require("../../shared/pageSize");
const { parseDateRange } = require("../../utils/dateRange");

const { ORDER_STATUSES, PAYMENT_STATUSES } = require("../../shared/constants");
const { isObjectId } = require("../../utils/objectId");

class AdminOrderService extends BaseService {
    validateId(id, label = "ID") {
        if (typeof id !== "string" || !isObjectId(id)) this.throwError(`${label} không hợp lệ`);
    }

    buildWhere({ keyword, orderStatus, paymentStatus, fromDate, toDate, eventId, organizerId }) {
        const where = {
            orderItems: {
                some: {
                    ticketType: {
                        event: {
                            ...(eventId ? { id: eventId } : {}),
                            ...(organizerId ? { organizerId } : {}),
                        },
                    },
                },
            },
        };
        if (orderStatus && ORDER_STATUSES.includes(orderStatus)) where.status = orderStatus;
        if (paymentStatus && PAYMENT_STATUSES.includes(paymentStatus)) {
            where.payments = { some: { status: paymentStatus } };
        }
        const range = parseDateRange(fromDate, toDate, 30);
        if (range?.rangeStart && range?.rangeEnd) {
            where.createdAt = { gte: range.rangeStart, lte: range.rangeEnd };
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

    summarize(order) {
        const payment = order.payments?.[0];
        const tickets = order.orderItems.flatMap((item) => item.tickets || []);
        return {
            id: order.id,
            orderCode: order.orderCode,
            orderStatus: order.status,
            paymentStatus: payment?.status || null,
            paymentMethod: payment?.method || null,
            paidAt: payment?.paidAt || null,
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
                            organizerId: item.ticketType.event.organizerId,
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
        page = 1,
        pageSize,
        keyword = "",
        orderStatus = "",
        paymentStatus = "",
        fromDate = "",
        toDate = "",
        eventId = "",
        organizerId = "",
    }) {
        if (eventId) this.validateId(eventId, "ID sự kiện");
        if (organizerId) this.validateId(organizerId, "ID organizer");

        const size = await resolvePageSize(pageSize, 10);
        const currentPage = Math.max(1, Number(page) || 1);
        const where = this.buildWhere({ keyword, orderStatus, paymentStatus, fromDate, toDate, eventId, organizerId });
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
                    user: { select: { id: true, username: true, email: true, profile: { select: { fullName: true } } } },
                    payments: {
                        select: { id: true, status: true, method: true, amount: true, paidAt: true },
                        orderBy: { createdAt: "desc" },
                        take: 1,
                    },
                    orderItems: {
                        select: {
                            tickets: { select: { id: true, status: true } },
                            ticketType: { select: { event: { select: { id: true, name: true, organizerId: true } } } },
                        },
                    },
                },
            }),
            prisma.order.count({ where }),
        ]);

        return {
            orders: orders.map((order) => this.summarize(order)),
            pagination: { currentPage, pageSize: size, total, totalPages: Math.ceil(total / size) },
        };
    }

    async getOrderDetail({ orderId }) {
        this.validateId(orderId, "ID đơn hàng");
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            select: {
                id: true,
                orderCode: true,
                status: true,
                totalAmount: true,
                createdAt: true,
                updatedAt: true,
                expiresAt: true,
                user: { select: { id: true, username: true, email: true, profile: { select: { fullName: true, phone: true } } } },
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
                                name: true,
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

        const summary = this.summarize(order);
        return {
            ...summary,
            buyer: { ...summary.buyer, phone: order.user?.profile?.phone || null },
            items: order.orderItems.map((item) => ({
                id: item.id,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                subtotal: item.subtotal,
                ticketType: item.ticketType.name,
                event: item.ticketType.event.name,
            })),
            tickets: order.orderItems.flatMap((item) =>
                (item.tickets || []).map((ticket) => ({
                    ...ticket,
                    ticketType: item.ticketType.name,
                    event: item.ticketType.event.name,
                }))
            ),
            payments: order.payments || [],
        };
    }
}

module.exports = new AdminOrderService();
