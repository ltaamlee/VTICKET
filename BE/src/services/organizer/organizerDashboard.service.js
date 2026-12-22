const prisma = require("../../config/prisma");
const { parseDateRange, toVnDateString } = require("../../utils/dateRange");

class OrganizerDashboardService {
    async getRevenueReport(organizerId, { startDate, endDate, eventId = "" } = {}) {
        if (!organizerId) {
            const error = new Error("Không xác định được tài khoản Ban tổ chức");
            error.statusCode = 401;
            throw error;
        }
        if (eventId && !/^[a-f\d]{24}$/i.test(eventId)) {
            const error = new Error("ID sự kiện không hợp lệ");
            error.statusCode = 400;
            throw error;
        }

        const range = parseDateRange(startDate, endDate, 30);
        const eventFilter = {
            event: { organizerId, ...(eventId ? { id: eventId } : {}) },
        };
        const paidPaymentFilter = {
            status: "SUCCESS",
            paidAt: { gte: range.rangeStart, lte: range.rangeEnd },
        };

        const [orders, ticketTypeGroups, resaleOrders] = await Promise.all([
            prisma.orderItem.findMany({
                where: {
                    ...eventFilter,
                    order: {
                        payments: { some: paidPaymentFilter },
                        status: { in: ["PAID", "REFUNDED"] },
                    },
                },
                select: {
                    subtotal: true,
                    ticketTypeId: true,
                    order: {
                        select: {
                            status: true,
                            payments: { where: paidPaymentFilter, select: { amount: true, paidAt: true } },
                        },
                    },
                },
            }),
            prisma.ticketType.findMany({
                where: eventFilter,
                select: {
                    id: true,
                    name: true,
                    price: true,
                    soldQuantity: true,
                    capacity: true,
                },
            }),
            prisma.resaleOrder.findMany({
                where: {
                    status: "PAID",
                    paidAt: { gte: range.rangeStart, lte: range.rangeEnd },
                    resale: {
                        ticket: { event: { organizerId, ...(eventId ? { id: eventId } : {}) } },
                    },
                },
                select: { totalAmount: true, platformFee: true, sellerAmount: true, paidAt: true },
            }),
        ]);

        const gross = orders.reduce((sum, item) => sum + item.subtotal, 0);
        const refunded = orders
            .filter((item) => item.order.status === "REFUNDED")
            .reduce((sum, item) => sum + item.subtotal, 0);
        const paid = gross - refunded;
        const resaleVolume = resaleOrders.reduce((sum, order) => sum + order.totalAmount, 0);
        const resalePlatformFee = resaleOrders.reduce((sum, order) => sum + order.platformFee, 0);

        const revenueByDay = range.days.map((date) => ({ date, revenue: 0, orders: 0 }));
        const revenueByDate = new Map(revenueByDay.map((entry) => [entry.date, entry]));
        let paidOrderCount = 0;
        for (const item of orders) {
            if (item.order.status === "REFUNDED") continue;
            paidOrderCount += 1;
            const paidAt = item.order.payments[0]?.paidAt;
            if (paidAt) {
                const entry = revenueByDate.get(toVnDateString(paidAt));
                if (entry) {
                    entry.revenue += item.subtotal;
                    entry.orders += 1;
                }
            }
        }

        const revenueByTicketType = ticketTypeGroups.map((ticketType) => {
            const items = orders.filter((item) => item.ticketTypeId === ticketType.id);
            return {
                id: ticketType.id,
                name: ticketType.name,
                soldQuantity: ticketType.soldQuantity,
                capacity: ticketType.capacity,
                revenue: items.reduce((sum, item) => sum + item.subtotal, 0),
            };
        });

        return {
            dateRange: { startDate: range.startDate, endDate: range.endDate },
            summary: {
                grossRevenue: gross,
                paidRevenue: paid,
                refundedRevenue: refunded,
                platformFee: resalePlatformFee,
                netRevenue: paid - resalePlatformFee,
                pendingReconciliation: 0,
                reconciledAmount: paid,
                paidOrders: paidOrderCount,
                ticketsSold: orders.reduce((sum, item) => sum + 1, 0),
                resaleVolume,
                resaleTransactions: resaleOrders.length,
            },
            revenueByDay,
            revenueByTicketType,
            note: "Doanh thu bán vé gốc chỉ tính đơn PAID có payment SUCCESS. Resale được theo dõi riêng, không cộng vào doanh thu bán vé.",
        };
    }

    async getDashboardData(organizerId, { startDate, endDate } = {}) {
        if (!organizerId) {
            const error = new Error("Không xác định được tài khoản Ban tổ chức");
            error.statusCode = 401;
            throw error;
        }

        const now = new Date();
        const range = parseDateRange(startDate, endDate, 7);

        const [
            totalEvents,
            upcomingEvents,
            issuedTickets,
            checkedInTickets,
            paidOrderItems,
            recentEvents,
        ] = await Promise.all([
            prisma.event.count({ where: { organizerId } }),
            prisma.event.count({
                where: { organizerId, startAt: { gte: now } },
            }),
            prisma.ticket.count({
                where: {
                    event: { organizerId },
                    status: { in: ["ISSUED", "CHECKED_IN"] },
                },
            }),
            prisma.ticket.count({
                where: { event: { organizerId }, status: "CHECKED_IN" },
            }),
            prisma.orderItem.findMany({
                where: {
                    order: {
                        status: "PAID",
                        payments: {
                            some: {
                                status: "SUCCESS",
                                paidAt: { gte: range.rangeStart, lte: range.rangeEnd },
                            },
                        },
                    },
                    ticketType: { event: { organizerId } },
                },
                select: {
                    subtotal: true,
                    createdAt: true,
                    order: {
                        select: {
                            payments: {
                                where: {
                                    status: "SUCCESS",
                                    paidAt: { gte: range.rangeStart, lte: range.rangeEnd },
                                },
                                select: { paidAt: true },
                            },
                        },
                    },
                },
            }),
            prisma.event.findMany({
                where: { organizerId },
                take: 5,
                orderBy: { createdAt: "desc" },
                select: {
                    id: true,
                    name: true,
                    status: true,
                    startAt: true,
                    location: true,
                    category: { select: { name: true } },
                },
            }),
        ]);

        // Số vé đã bán theo từng sự kiện.
        // _count.tickets trước đây đếm MỌI vé (kể cả CANCELLED/EXPIRED/RESERVED)
        // nên số vé hiển thị theo sự kiện bị sai -> chỉ tính vé đã phát hành.
        const eventIds = recentEvents.map((event) => event.id);
        const soldTicketsByEvent = eventIds.length
            ? await prisma.ticket.groupBy({
                  by: ["eventId"],
                  where: {
                      eventId: { in: eventIds },
                      status: { in: ["ISSUED", "CHECKED_IN"] },
                  },
                  _count: { _all: true },
              })
            : [];
        const soldCountMap = new Map(
            soldTicketsByEvent.map((entry) => [entry.eventId, entry._count._all])
        );

        const revenueByDay = range.days.map((date) => ({
            date,
            revenue: 0,
        }));
        const revenueByDate = new Map(
            revenueByDay.map((entry) => [entry.date, entry])
        );

        for (const item of paidOrderItems) {
            const paidAt = item.order.payments[0]?.paidAt || item.createdAt;
            const date = toVnDateString(paidAt);
            const entry = revenueByDate.get(date);
            if (entry) entry.revenue += item.subtotal;
        }

        const rangeRevenue = paidOrderItems.reduce(
            (total, item) => total + item.subtotal,
            0
        );

        return {
            statistics: {
                totalEvents,
                upcomingEvents,
                issuedTickets,
                checkedInTickets,
                revenue: rangeRevenue,
                revenue7Days: rangeRevenue,
            },
            dateRange: {
                startDate: range.startDate,
                endDate: range.endDate,
            },
            revenueByDay,
            recentEvents: recentEvents.map((event) => ({
                ...event,
                soldTickets: soldCountMap.get(event.id) || 0,
            })),
        };
    }
}

module.exports = new OrganizerDashboardService();
