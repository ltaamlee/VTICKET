const prisma = require("../../config/prisma");
const { parseDateRange, toVnDateString } = require("../../utils/dateRange");

const DAY_MS = 86400000;
const {
    WITHDRAWAL_ACTIVE_STATUSES: WITHDRAW_ACTIVE,
    WITHDRAWAL_FAILED_STATUSES: WITHDRAW_FAILED,
    TOPUP_FAILED_STATUSES: TOPUP_FAILED,
} = require("../../shared/constants");

/** Khoảng thời gian liền trước (cùng độ dài) để so sánh tăng trưởng. */
function previousRange(range) {
    const rangeEnd = new Date(range.rangeStart.getTime() - 1);
    const rangeStart = new Date(range.rangeStart.getTime() - range.days.length * DAY_MS);
    return {
        startDate: toVnDateString(rangeStart),
        endDate: toVnDateString(rangeEnd),
        rangeStart,
        rangeEnd,
    };
}

/** Tỷ lệ thay đổi (%) so với kỳ trước; kỳ trước = 0 thì trả null (không chia cho 0). */
function growth(current, previous) {
    if (!previous) return current ? null : 0;
    return Math.round(((current - previous) / previous) * 1000) / 10;
}

/** Gom các bản ghi có trường ngày vào từng ngày (giờ Việt Nam). */
function bucketByDay(rows, dateField, valueField, days) {
    const map = new Map(
        days.map((date) => [date, { date, value: 0, count: 0 }])
    );
    for (const row of rows) {
        const raw = row[dateField];
        if (!raw) continue;
        const entry = map.get(toVnDateString(raw));
        if (!entry) continue;
        if (valueField) entry.value += Number(row[valueField]) || 0;
        entry.count += 1;
    }
    return [...map.values()];
}

class AdminDashboardService {
    getOverview = async ({ startDate, endDate } = {}) => {
        const range = parseDateRange(startDate, endDate, 7);
        const prev = previousRange(range);

        const inRange = (field) => ({ [field]: { gte: range.rangeStart, lte: range.rangeEnd } });
        const inPrev = (field) => ({ [field]: { gte: prev.rangeStart, lte: prev.rangeEnd } });

        const [
            totalUsers,
            newUsers,
            prevNewUsers,
            totalEvents,
            activeEvents,
            pendingEvents,
            eventStatusGroups,
            eventsCreated,
            totalOrders,
            ordersPaid,
            ordersPending,
            orderStatusGroups,
            revenuePayments,
            prevRevenuePayments,
            resalePaid,
            prevPaymentsByDay,
            topupAgg,
            topupCount,
            walletPaymentAgg,
            walletPaymentCount,
            withdrawProcessing,
            withdrawFailed,
            topupFailed,
            paymentFailed,
            paymentReview,
            withdrawAttention,
            emailAttention,
        ] = await Promise.all([
            // ----- Người dùng -----
            prisma.user.count(),
            prisma.user.count({ where: inRange("createdAt") }),
            prisma.user.count({ where: inPrev("createdAt") }),
            // ----- Sự kiện -----
            prisma.event.count(),
            prisma.event.count({ where: { status: { in: ["APPROVED", "ENDED"] } } }),
            prisma.event.count({ where: { status: "PENDING" } }),
            // Dùng raw aggregate vì DB có thể còn giá trị COMPLETED từ schema cũ
            // (Prisma client hiện tại chỉ nhận ENDED -> groupBy sẽ throw).
            prisma.$runCommandRaw({
                aggregate: "events",
                pipeline: [
                    { $group: { _id: "$status", count: { $sum: 1 } } },
                ],
                cursor: {},
            }),
            prisma.event.findMany({
                where: inRange("createdAt"),
                select: { createdAt: true },
            }),
            // ----- Đơn hàng -----
            prisma.order.count({ where: inRange("createdAt") }),
            prisma.order.count({ where: { status: "PAID", ...inRange("createdAt") } }),
            prisma.order.count({ where: { status: "PENDING_PAYMENT", ...inRange("createdAt") } }),
            prisma.order.count({ where: { status: "CANCELLED", ...inRange("createdAt") } }),
            prisma.order.count({ where: { status: "REFUNDED", ...inRange("createdAt") } }),
            prisma.order.groupBy({
                by: ["status"],
                where: inRange("createdAt"),
                _count: { _all: true },
            }),
            // ----- Doanh thu (chỉ giao dịch thành công) -----
            prisma.payment.findMany({
                where: {
                    status: "SUCCESS",
                    ...inRange("paidAt"),
                    order: { status: { not: "REFUNDED" } },
                },
                select: { amount: true, paidAt: true, method: true },
            }),
            prisma.payment.aggregate({
                where: {
                    status: "SUCCESS",
                    ...inPrev("paidAt"),
                    order: { status: { not: "REFUNDED" } },
                },
                _sum: { amount: true },
            }),
            prisma.resaleOrder.findMany({
                where: { status: "PAID", ...inRange("paidAt") },
                select: { totalAmount: true, paidAt: true },
            }),
            prisma.resaleOrder.aggregate({
                where: { status: "PAID", ...inPrev("paidAt") },
                _sum: { totalAmount: true },
            }),
            prisma.payment.findMany({
                where: {
                    status: "SUCCESS",
                    ...inPrev("paidAt"),
                    order: { status: { not: "REFUNDED" } },
                },
                select: { amount: true, paidAt: true },
            }),
            prisma.resaleOrder.findMany({
                where: { status: "PAID", ...inPrev("paidAt") },
                select: { totalAmount: true, paidAt: true },
            }),
            // ----- Ví & thanh toán -----
            prisma.walletTopup.aggregate({
                where: { status: "PAID", ...inRange("paidAt") },
                _sum: { amount: true },
            }),
            prisma.walletTopup.count({ where: { status: "PAID", ...inRange("paidAt") } }),
            prisma.walletTransaction.aggregate({
                where: { type: "WALLET_PAYMENT", status: "COMPLETED", ...inRange("createdAt") },
                _sum: { amount: true },
            }),
            prisma.walletTransaction.count({
                where: { type: "WALLET_PAYMENT", status: "COMPLETED", ...inRange("createdAt") },
            }),
            prisma.withdrawRequest.count({ where: { status: { in: WITHDRAW_ACTIVE } } }),
            prisma.withdrawRequest.count({ where: { status: { in: WITHDRAW_FAILED } } }),
            prisma.walletTopup.count({ where: { status: { in: TOPUP_FAILED } } }),
            prisma.payment.count({ where: { status: "FAILED" } }),
            prisma.payment.count({ where: { status: "REVIEW_REQUIRED" } }),
            prisma.withdrawRequest.count({
                where: { status: "PROCESSING", payoutReference: null },
            }),
            prisma.ticketEmailDelivery.count({
                where: { status: { in: ["FAILED", "REVIEW_REQUIRED"] } },
            }),
        ]);

        // ===== Doanh thu =====
        // Giao dịch resale đã tạo một Payment giả lập trong finalizeResalePurchase,
        // nên chỉ giữ làm chỉ số giám sát riêng, không cộng lại vào tổng doanh thu.
        // Prisma findMany có thể trả object lạ (client cũ / adapter trả { data: [] }).
        // Chuẩn hoá về mảng để các phép reduce/map không bao giờ crash dashboard.
        const asArray = (value) => (Array.isArray(value) ? value : []);
        const payments = asArray(revenuePayments);
        const resaleRows = asArray(resalePaid);
        const prevPaymentRows = asArray(prevPaymentsByDay);

        const ticketRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
        const resaleRevenue = resaleRows.reduce((sum, r) => sum + (r.totalAmount || 0), 0);
        const totalRevenue = ticketRevenue;
        const prevRevenue = prevRevenuePayments?._sum?.amount || 0;

        // Doanh thu theo ngày (chỉ payment SUCCESS của đơn chưa hoàn tiền).
        const revenueByDay = bucketByDay(
            payments.map((p) => ({ paidAt: p.paidAt, amount: p.amount })),
            "paidAt",
            "amount",
            range.days
        );

        // Doanh thu theo phương thức thanh toán.
        const revenueByMethod = new Map();
        for (const p of payments) {
            const key = p.method || "OTHER";
            revenueByMethod.set(key, (revenueByMethod.get(key) || 0) + (p.amount || 0));
        }

        // ===== Sự kiện tạo theo ngày =====
        const eventsByDay = bucketByDay(
            asArray(eventsCreated),
            "createdAt",
            null,
            range.days
        ).map((entry) => ({ date: entry.date, count: entry.count }));

        // ===== So sánh doanh thu kỳ này / kỳ trước theo từng ngày =====
        const prevDays = Array.from({ length: range.days.length }, (_, idx) =>
            toVnDateString(new Date(prev.rangeStart.getTime() + idx * DAY_MS))
        );
        const prevByDay = bucketByDay(
            prevPaymentRows.map((p) => ({ paidAt: p.paidAt, amount: p.amount })),
            "paidAt",
            "amount",
            prevDays
        );
        const revenueComparison = range.days.map((date, idx) => ({
            date,
            current: revenueByDay[idx]?.value || 0,
            previous: prevByDay[idx]?.value || 0,
        }));

        return {
            dateRange: { startDate: range.startDate, endDate: range.endDate },
            previousDateRange: { startDate: prev.startDate, endDate: prev.endDate },

            // 4 KPI chính
            kpis: {
                users: {
                    total: totalUsers,
                    inRange: newUsers,
                    growth: growth(newUsers, prevNewUsers),
                },
                events: {
                    total: totalEvents,
                    active: activeEvents,
                    pending: pendingEvents,
                },
                orders: {
                    total: totalOrders,
                    paid: ordersPaid,
                    pending: ordersPending,
                },
                revenue: {
                    total: totalRevenue,
                    ticket: ticketRevenue,
                    resale: resaleRevenue,
                    previous: prevRevenue,
                    growth: growth(totalRevenue, prevRevenue),
                },
            },

            // Giữ tương thích với FE cũ dùng `statistics`.
            statistics: {
                totalUsers,
                totalEvents,
                totalOrders,
                totalRevenue,
            },

            charts: {
                revenueByDay,
                revenueComparison,
                revenueByMethod: [...revenueByMethod.entries()].map(([method, amount]) => ({
                    method,
                    amount,
                })),
                orderStatus: asArray(orderStatusGroups).map((group) => ({
                    status: group.status,
                    count: group._count?._all || 0,
                })),
                eventStatus: Object.entries(
                    asArray(eventStatusGroups?.cursor?.firstBatch).reduce((acc, group) => {
                        const status = group._id === "COMPLETED" ? "ENDED" : group._id;
                        acc[status] = (acc[status] || 0) + group.count;
                        return acc;
                    }, {})
                ).map(([status, count]) => ({ status, count })),
                eventsByDay,
            },

            // Tài chính: ví điện tử & thanh toán
            finance: {
                topup: {
                    count: topupCount,
                    amount: topupAgg?._sum?.amount || 0,
                    failedCount: topupFailed,
                },
                ticketPayment: {
                    count: walletPaymentCount,
                    amount: Math.abs(walletPaymentAgg?._sum?.amount || 0),
                },
                withdraw: {
                    processing: withdrawProcessing,
                    failed: withdrawFailed,
                    needsAttention: withdrawAttention,
                },
                reconciliation: {
                    sepayReview: paymentReview,
                    paymentFailed,
                    topupFailed,
                    withdrawNeedsAttention: withdrawAttention,
                    emailFailed: emailAttention,
                },
            },
        };
    };

    getDashboardData = async (params) => {
        return this.getOverview(params);
    };

    /**
     * Hoạt động gần đây (hợp nhất nhiều nguồn, sắp xếp mới nhất trước).
     * Mỗi mục lấy tối đa `limit` bản ghi, gộp lại rồi cắt lấy `limit`.
     */
    getRecentActivities = async ({ limit = 10 } = {}) => {
        const take = Math.min(30, Math.max(1, Number(limit) || 10));

        const [users, events, topups, withdrawals, orders, resaleOrders] =
            await Promise.all([
                prisma.user.findMany({
                    take,
                    orderBy: { createdAt: "desc" },
                    select: {
                        id: true,
                        email: true,
                        createdAt: true,
                        profile: { select: { fullName: true } },
                    },
                }),
                prisma.event.findMany({
                    take,
                    orderBy: { createdAt: "desc" },
                    select: { id: true, name: true, createdAt: true },
                }),
                prisma.walletTopup.findMany({
                    take,
                    orderBy: { createdAt: "desc" },
                    where: { status: "PAID" },
                    select: { id: true, reference: true, amount: true, paidAt: true },
                }),
                prisma.withdrawRequest.findMany({
                    take,
                    orderBy: { createdAt: "desc" },
                    select: {
                        id: true,
                        requestCode: true,
                        amount: true,
                        status: true,
                        createdAt: true,
                    },
                }),
                prisma.order.findMany({
                    take,
                    orderBy: { createdAt: "desc" },
                    where: { status: "PAID" },
                    select: { id: true, orderCode: true, totalAmount: true, updatedAt: true },
                }),
                prisma.resaleOrder.findMany({
                    take,
                    orderBy: { paidAt: "desc" },
                    where: { status: "PAID" },
                    select: { id: true, orderCode: true, totalAmount: true, paidAt: true },
                }),
            ]);

        const asArray = (value) => (Array.isArray(value) ? value : []);

        const activities = [
            ...asArray(users).map((u) => ({
                id: `user:${u.id}`,
                kind: "USER_REGISTERED",
                title: "Người dùng đăng ký mới",
                description: u.profile?.fullName || u.email,
                amount: null,
                at: u.createdAt,
                link: "/admin/users",
            })),
            ...asArray(events).map((e) => ({
                id: `event:${e.id}`,
                kind: "EVENT_CREATED",
                title: "Sự kiện mới được tạo",
                description: e.name,
                amount: null,
                at: e.createdAt,
                link: "/admin/events",
            })),
            ...asArray(topups).map((t) => ({
                id: `topup:${t.id}`,
                kind: "WALLET_TOPUP",
                title: "Nạp tiền vào ví",
                description: t.reference,
                amount: t.amount,
                at: t.paidAt || null,
                link: "/admin/withdrawals",
            })),
            ...asArray(withdrawals).map((w) => ({
                id: `withdraw:${w.id}`,
                kind: "WITHDRAW_REQUEST",
                title: "Yêu cầu rút tiền",
                description: `${w.requestCode} · ${w.status}`,
                amount: w.amount,
                at: w.createdAt,
                link: "/admin/withdrawals",
            })),
            ...asArray(orders).map((o) => ({
                id: `order:${o.id}`,
                kind: "ORDER_PAID",
                title: "Đơn hàng đã thanh toán",
                description: o.orderCode,
                amount: o.totalAmount,
                at: o.updatedAt,
                link: "/admin/events",
            })),
            ...asArray(resaleOrders).map((r) => ({
                id: `resale:${r.id}`,
                kind: "RESALE_PAID",
                title: "Đơn bán lại đã thanh toán",
                description: r.orderCode,
                amount: r.totalAmount,
                at: r.paidAt || null,
                link: "/admin/withdrawals",
            })),
        ]
            .filter((item) => item.at)
            .sort((a, b) => new Date(b.at) - new Date(a.at))
            .slice(0, take);

        return activities;
    };

    /**
     * Cảnh báo hệ thống - CHỈ trả về mục có dữ liệu thực tế (count > 0).
     * Không tạo cảnh báo giả khi mọi thứ bình thường.
     */
    getSystemAlerts = async () => {
        const [paymentFailed, paymentReview, emailFailed, withdrawAttention, topupFailed] =
            await Promise.all([
                prisma.payment.count({ where: { status: "FAILED" } }),
                prisma.payment.count({ where: { status: "REVIEW_REQUIRED" } }),
                prisma.ticketEmailDelivery.count({
                    where: { status: { in: ["FAILED", "REVIEW_REQUIRED"] } },
                }),
                prisma.withdrawRequest.count({
                    where: {
                        OR: [
                            { status: "PROCESSING", payoutReference: null },
                            { status: { in: WITHDRAW_FAILED } },
                        ],
                    },
                }),
                prisma.walletTopup.count({ where: { status: { in: TOPUP_FAILED } } }),
            ]);

        const alerts = [];

        if (paymentReview > 0) {
            alerts.push({
                id: "sepay-review",
                level: "critical",
                title: "Thanh toán cần đối soát SePay",
                description: `${paymentReview} giao dịch thanh toán ở trạng thái cần kiểm tra thủ công.`,
                count: paymentReview,
                link: "/admin/withdrawals",
            });
        }
        if (withdrawAttention > 0) {
            alerts.push({
                id: "withdraw-attention",
                level: "critical",
                title: "Rút tiền cần xử lý",
                description: `${withdrawAttention} yêu cầu rút đang treo hoặc thất bại, cần đối soát với cổng chi trả.`,
                count: withdrawAttention,
                link: "/admin/withdrawals",
            });
        }
        if (paymentFailed > 0) {
            alerts.push({
                id: "payment-failed",
                level: "warning",
                title: "Thanh toán thất bại",
                description: `${paymentFailed} giao dịch thanh toán thất bại.`,
                count: paymentFailed,
                link: "/admin/withdrawals",
            });
        }
        if (emailFailed > 0) {
            alerts.push({
                id: "email-failed",
                level: "warning",
                title: "Gửi email vé lỗi",
                description: `${emailFailed} lượt gửi email vé thất bại hoặc cần kiểm tra.`,
                count: emailFailed,
                link: "/admin/events",
            });
        }
        if (topupFailed > 0) {
            alerts.push({
                id: "topup-failed",
                level: "info",
                title: "Lượt nạp ví chưa hoàn tất",
                description: `${topupFailed} lượt nạp ví hết hạn hoặc đã huỷ.`,
                count: topupFailed,
                link: "/admin/withdrawals",
            });
        }

        return alerts;
    };

    getPendingCounts = async () => {
        const [organizerRequests, events, withdrawals, supportTickets] =
            await Promise.all([
                prisma.organizerRequest.count({ where: { status: "PENDING" } }),
                prisma.event.count({ where: { status: "PENDING" } }),
                prisma.withdrawRequest.count({
                    where: { status: { in: WITHDRAW_ACTIVE } },
                }),
                // Yêu cầu hỗ trợ chưa đọc (badge kiểu hộp thư).
                prisma.supportTicket.count({
                    where: { deletedAt: null, readAt: null },
                }),
            ]);

        return { organizerRequests, events, withdrawals, supportTickets };
    };
}

module.exports = new AdminDashboardService();
