const prisma = require("../../config/prisma");
const { parseDateRange, toVnDateString } = require("../../utils/dateRange");
const {
    BadRequestException,
    UnauthorizedException,
} = require("../../exceptions");

const { roundVnd } = require("../../utils/money");

const OBJECT_ID_RE = /^[a-f\d]{24}$/i;

async function loadTicketSales({ organizerId = null, eventId = "", startDate, endDate, defaultDays = 7 } = {}) {
    const range = parseDateRange(startDate, endDate, defaultDays);
    const eventScope = {
        ...(organizerId ? { organizerId } : {}),
        ...(eventId ? { id: String(eventId) } : {}),
    };
    const paidInRange = {
        status: "SUCCESS",
        paidAt: { gte: range.rangeStart, lte: range.rangeEnd },
    };
    const orderItems = await prisma.orderItem.findMany({
        where: {
            ticketType: { event: eventScope },
            order: {
                status: { in: ["PAID", "REFUNDED"] },
                payments: { some: paidInRange },
            },
        },
        select: {
            subtotal: true,
            quantity: true,
            ticketTypeId: true,
            orderId: true,
            order: {
                select: {
                    id: true,
                    status: true,
                    orderCode: true,
                    payments: {
                        where: paidInRange,
                        select: { paidAt: true, method: true },
                    },
                },
            },
        },
    });
    return { range, eventScope, orderItems };
}

function summarizeTicketSales(orderItems) {
    const orderSubtotal = new Map();
    const orderStatus = new Map();
    const orderPaidAt = new Map();
    let gross = 0;
    let refunded = 0;
    let ticketsSold = 0;
    for (const item of orderItems) {
        const isRefunded = item.order.status === "REFUNDED";
        const subtotal = roundVnd(item.subtotal);
        gross += subtotal;
        if (isRefunded) refunded += subtotal;
        else ticketsSold += item.quantity || 0;

        orderSubtotal.set(item.orderId, (orderSubtotal.get(item.orderId) || 0) + subtotal);
        orderStatus.set(item.orderId, item.order.status);
        const paidAt = item.order.payments?.[0]?.paidAt;
        if (paidAt) orderPaidAt.set(item.orderId, paidAt);
    }
    return {
        gross,
        refunded,
        net: gross - refunded,
        ticketsSold,
        orderSubtotal,
        orderStatus,
        orderPaidAt,
    };
}


class RevenueService {
    async buildReport({
        organizerId = null,
        eventId = "",
        startDate,
        endDate,
        defaultDays = 30,
    } = {}) {
        if (organizerId && !OBJECT_ID_RE.test(String(organizerId))) {
            throw new UnauthorizedException("Không xác định được tài khoản Ban tổ chức");
        }
        if (eventId && !OBJECT_ID_RE.test(String(eventId))) {
            throw new BadRequestException("ID sự kiện không hợp lệ");
        }

        const range = parseDateRange(startDate, endDate, defaultDays);
        const eventScope = {
            ...(organizerId ? { organizerId } : {}),
            ...(eventId ? { id: String(eventId) } : {}),
        };
        const paidInRange = {
            status: "SUCCESS",
            paidAt: { gte: range.rangeStart, lte: range.rangeEnd },
        };

        const [ticketTypesRaw, orderItems, resaleOrders] =
            await Promise.all([
                prisma.ticketType.findMany({
                    where: { event: eventScope },
                    select: {
                        id: true,
                        name: true,
                        price: true,
                        soldQuantity: true,
                        capacity: true,
                        eventId: true,
                    },
                }),
                prisma.orderItem.findMany({
                    where: {
                        ticketType: { event: eventScope },
                        order: {
                            status: { in: ["PAID", "REFUNDED"] },
                            payments: { some: paidInRange },
                        },
                    },
                    select: {
                        subtotal: true,
                        quantity: true,
                        ticketTypeId: true,
                        orderId: true,
                        order: {
                            select: {
                                id: true,
                                status: true,
                                orderCode: true,
                                payments: {
                                    where: paidInRange,
                                    select: { paidAt: true, method: true },
                                },
                            },
                        },
                    },
                }),
                prisma.resaleOrder.findMany({
                    where: {
                        status: { in: ["PAID", "REFUNDED"] },
                        paidAt: { gte: range.rangeStart, lte: range.rangeEnd },
                        resale: { ticket: { event: eventScope } },
                    },
                    select: {
                        id: true,
                        totalAmount: true,
                        platformFee: true,
                        sellerAmount: true,
                        status: true,
                        paidAt: true,
                    },
                }),
            ]);

        const eventIds = [...new Set(ticketTypesRaw.map((type) => type.eventId).filter(Boolean))];
        const events = eventIds.length
            ? await prisma.event.findMany({
                  where: { id: { in: eventIds } },
                  select: { id: true, name: true, organizerId: true },
              })
            : [];
        const eventMap = new Map(events.map((entry) => [entry.id, entry]));
        const ticketTypes = ticketTypesRaw.map((type) => ({
            ...type,
            event: type.eventId ? eventMap.get(type.eventId) || null : null,
        }));

        const orderIds = [...new Set(orderItems.map((item) => item.orderId))];
        const resaleIds = resaleOrders.map((order) => order.id);
        const ledgerRefs = [];
        if (orderIds.length) {
            ledgerRefs.push({ referenceType: "ORDER", referenceId: { in: orderIds } });
        }
        if (resaleIds.length) {
            ledgerRefs.push({ referenceType: "RESALE_ORDER", referenceId: { in: resaleIds } });
        }
        const ledger = ledgerRefs.length
            ? await prisma.walletTransaction.findMany({
                  where: { status: "COMPLETED", OR: ledgerRefs },
                  select: { type: true, amount: true, referenceType: true, referenceId: true },
              })
            : [];

        // Chỉ 3 số liệu lấy từ sổ cái, không tính lại theo tỷ lệ phí hiện tại:
        // orderPlatformFee: phí sàn vé gốc (ORDER), resalePlatformFee: phí sàn bán lại (RESALE_ORDER),
        // organizerRevenue: tiền thực nhận của BTC (EVENT_REVENUE, đã trừ phí/đảo hoàn tiền).
        const orderPlatformFee = roundVnd(
            ledger
                .filter((entry) => entry.type === "PLATFORM_FEE" && entry.referenceType === "ORDER")
                .reduce((sum, entry) => sum + roundVnd(entry.amount), 0)
        );
        const resalePlatformFee = roundVnd(
            ledger
                .filter((entry) => entry.type === "PLATFORM_FEE" && entry.referenceType === "RESALE_ORDER")
                .reduce((sum, entry) => sum + roundVnd(entry.amount), 0)
        );
        const organizerRevenue = roundVnd(
            ledger
                .filter((entry) => entry.type === "EVENT_REVENUE")
                .reduce((sum, entry) => sum + roundVnd(entry.amount), 0)
        );
        const resaleSellerCredited = roundVnd(
            ledger
                .filter((entry) => entry.type === "RESALE_SALE")
                .reduce((sum, entry) => sum + roundVnd(entry.amount), 0)
        );
        const creditedOrders = new Set();
        const reversedOrders = new Set();
        for (const entry of ledger) {
            if (entry.type === "EVENT_REVENUE" && entry.referenceId) {
                // amount âm = bút toán đảo khi hoàn tiền; amount dương = ghi có doanh thu.
                if (roundVnd(entry.amount) < 0) reversedOrders.add(entry.referenceId);
                else creditedOrders.add(entry.referenceId);
            }
        }

        // ===== Tổng hợp doanh số vé =====
        const ticketTypeMap = new Map(ticketTypes.map((type) => [type.id, type]));
        const eventIdByOrder = new Map();
        const orderSubtotal = new Map();
        const orderStatus = new Map();
        const orderPaidAt = new Map();
        let grossRaw = 0;
        let refundedRaw = 0;
        let ticketsSold = 0;
        for (const item of orderItems) {
            const isRefunded = item.order.status === "REFUNDED";
            const subtotal = roundVnd(item.subtotal);
            grossRaw += subtotal;
            if (isRefunded) refundedRaw += subtotal;
            else ticketsSold += item.quantity || 0;

            orderSubtotal.set(item.orderId, (orderSubtotal.get(item.orderId) || 0) + subtotal);
            orderStatus.set(item.orderId, item.order.status);
            const paidAt = item.order.payments?.[0]?.paidAt;
            if (paidAt) orderPaidAt.set(item.orderId, paidAt);
            eventIdByOrder.set(
                item.orderId,
                ticketTypeMap.get(item.ticketTypeId)?.event?.id || null
            );
        }
        const gross = grossRaw;
        const refunded = refundedRaw;
        const netTicketRevenue = gross - refunded;

        // Đối soát ghi có ví (chỉ kiểm tra đơn đã ghi/đảo bút toán, không tính lại phí).
        const missingCreditOrders = [...orderSubtotal.keys()].filter(
            (orderId) =>
                (orderSubtotal.get(orderId) || 0) > 0 &&
                orderStatus.get(orderId) !== "REFUNDED" &&
                !creditedOrders.has(orderId)
        );
        const missingReversalOrders = [...orderStatus.entries()]
            .filter(([orderId, status]) => status === "REFUNDED" && !reversedOrders.has(orderId))
            .map(([orderId]) => orderId);

        // Doanh thu theo ngày
        const revenueByDay = range.days.map((date) => ({ date, revenue: 0, orders: 0 }));
        const dayMap = new Map(revenueByDay.map((entry) => [entry.date, entry]));
        for (const [orderId, paidAt] of orderPaidAt) {
            if (orderStatus.get(orderId) === "REFUNDED") continue;
            const entry = dayMap.get(toVnDateString(paidAt));
            if (!entry) continue;
            entry.revenue += orderSubtotal.get(orderId) || 0;
            entry.orders += 1;
        }

        // Theo hạng vé
        const revenueByTicketType = ticketTypes.map((type) => {
            const items = orderItems.filter(
                (item) => item.ticketTypeId === type.id && item.order.status !== "REFUNDED"
            );
            return {
                id: type.id,
                name: type.name,
                eventId: type.event?.id || null,
                eventName: type.event?.name || null,
                soldQuantity: type.soldQuantity,
                capacity: type.capacity,
                revenue: items.reduce((sum, item) => sum + roundVnd(item.subtotal), 0),
            };
        });

        // Theo sự kiện
        const byEventMap = new Map();
        const ensureEvent = (id, name) => {
            if (!id) return null;
            if (!byEventMap.has(id)) {
                byEventMap.set(id, {
                    eventId: id,
                    eventName: name || null,
                    grossRevenue: 0,
                    refundedRevenue: 0,
                    netRevenue: 0,
                    ticketsSold: 0,
                    organizerRevenue: 0,
                    platformFee: 0,
                });
            }
            return byEventMap.get(id);
        };
        for (const type of ticketTypes) ensureEvent(type.event?.id, type.event?.name);
        for (const item of orderItems) {
            const eventId = ticketTypeMap.get(item.ticketTypeId)?.event?.id;
            const row = ensureEvent(eventId);
            if (!row) continue;
            const subtotal = roundVnd(item.subtotal);
            row.grossRevenue += subtotal;
            if (item.order.status === "REFUNDED") row.refundedRevenue += subtotal;
            else {
                row.netRevenue += subtotal;
                row.ticketsSold += item.quantity || 0;
            }
        }
        for (const entry of ledger) {
            if (entry.referenceType !== "ORDER" || !entry.referenceId) continue;
            const row = ensureEvent(eventIdByOrder.get(entry.referenceId));
            if (!row) continue;
            const amount = roundVnd(entry.amount);
            if (entry.type === "EVENT_REVENUE") row.organizerRevenue += amount;
            if (entry.type === "PLATFORM_FEE") row.platformFee += amount;
        }
        const byEvent = [...byEventMap.values()].sort((a, b) => b.grossRevenue - a.grossRevenue);

        // Theo Organizer
        let byOrganizer = null;
        if (!organizerId) {
            const organizerIds = [...new Set(ticketTypes.map((type) => type.event?.organizerId).filter(Boolean))];
            const organizers = organizerIds.length
                ? await prisma.user.findMany({
                      where: { id: { in: organizerIds } },
                      select: { id: true, email: true, profile: { select: { fullName: true } } },
                  })
                : [];
            const organizerMap = new Map(
                organizers.map((user) => [
                    user.id,
                    {
                        organizerId: user.id,
                        organizerName: user.profile?.fullName || user.email,
                        email: user.email,
                        grossRevenue: 0,
                        refundedRevenue: 0,
                        netRevenue: 0,
                        ticketsSold: 0,
                        organizerRevenue: 0,
                        platformFee: 0,
                        events: 0,
                    },
                ])
            );
            for (const eventId of byEventMap.keys()) {
                const type = ticketTypes.find((entry) => entry.event?.id === eventId);
                const row = organizerMap.get(type?.event?.organizerId);
                if (row) row.events += 1;
            }
            for (const eventRow of byEvent) {
                const type = ticketTypes.find((entry) => entry.event?.id === eventRow.eventId);
                const row = organizerMap.get(type?.event?.organizerId);
                if (!row) continue;
                row.grossRevenue += eventRow.grossRevenue;
                row.refundedRevenue += eventRow.refundedRevenue;
                row.netRevenue += eventRow.netRevenue;
                row.ticketsSold += eventRow.ticketsSold;
                row.organizerRevenue += eventRow.organizerRevenue;
                row.platformFee += eventRow.platformFee;
            }
            byOrganizer = [...organizerMap.values()].sort((a, b) => b.grossRevenue - a.grossRevenue);
        }

        return {
            dateRange: { startDate: range.startDate, endDate: range.endDate },
            summary: {
                grossRevenue: gross,
                refundedRevenue: refunded,
                netRevenue: netTicketRevenue,
                orderPlatformFee,
                resalePlatformFee,
                totalPlatformFee: orderPlatformFee + resalePlatformFee,
                organizerRevenue,
                resaleSellerCredited,
                paidOrders: orderPaidAt.size,
                ticketsSold,
                resaleVolume: resaleOrders
                    .filter((order) => order.status === "PAID")
                    .reduce((sum, order) => sum + roundVnd(order.totalAmount), 0),
                resaleTransactions: resaleOrders.filter((order) => order.status === "PAID").length,
                resaleRefunded: resaleOrders
                    .filter((order) => order.status === "REFUNDED")
                    .reduce((sum, order) => sum + roundVnd(order.totalAmount), 0),
            },
            reconciliation: {
                creditedAmount: organizerRevenue,
                ordersWithCredit: creditedOrders.size,
                ordersMissingCredit: missingCreditOrders.length,
                missingCreditOrderIds: missingCreditOrders.slice(0, 50),
                ordersMissingReversal: missingReversalOrders.length,
                missingReversalOrderIds: missingReversalOrders.slice(0, 50),
                refundsNotReversed: missingReversalOrders.length > 0,
            },
            revenueByDay,
            revenueByTicketType,
            byEvent,
            byOrganizer
        };
    }

    async getOrganizerReport(organizerId, params = {}) {
        return this.buildReport({ ...params, organizerId, defaultDays: 30 });
    }

    async getAdminReport(params = {}) {
        return this.buildReport({ ...params, organizerId: null, defaultDays: 30 });
    }
}

module.exports = new RevenueService();
module.exports.loadTicketSales = loadTicketSales;
module.exports.summarizeTicketSales = summarizeTicketSales;
