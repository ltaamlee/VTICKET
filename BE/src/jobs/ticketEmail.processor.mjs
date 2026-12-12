import QRCode from "qrcode";
import { UnrecoverableError } from "bullmq";
import emailTemplates from "../shared/emailTemplates.js";

const {
    BRAND,
    escapeHtml,
    formatMoney,
    renderEmailLayout,
    renderButton,
    renderTicketCard,
    renderInfoTable,
} = emailTemplates;

function frontendUrl() {
    const url = new URL(process.env.FRONTEND_URL);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash ||
        (process.env.NODE_ENV === "production" && url.protocol !== "https:")) {
        throw new Error("FRONTEND_URL không hợp lệ");
    }
    return url.toString().replace(/\/+$/, "");
}

async function prepareEmail(prisma, orderId) {
    const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
            user: {
                select: {
                    email: true,
                    profile: { select: { fullName: true, phone: true } },
                },
            },
            payments: true,
            orderItems: {
                include: {
                    ticketType: { include: { event: true, session: true, zone: true } },
                    tickets: { include: { seat: true } },
                },
            },
        },
    });
    if (!order || order.status !== "PAID" || !order.user?.email || !order.orderItems.length) {
        throw new Error("Đơn hàng không đủ điều kiện gửi vé");
    }
    const attachments = [];
    const sections = [];
    const totalTickets = order.orderItems.reduce((sum, item) => sum + item.quantity, 0);
    let ticketIndex = 0;
    for (const item of order.orderItems) {
        if (item.tickets.length !== item.quantity) throw new Error("Đơn hàng thiếu vé");
        for (const ticket of item.tickets) {
            if (!["ISSUED", "CHECKED_IN"].includes(ticket.status)) throw new Error("Vé chưa được phát hành");
            const cid = `ticket-${ticket.id}@vticket`;
            attachments.push({ filename: `${ticket.ticketCode}.png`, content: await QRCode.toBuffer(ticket.qrToken), cid });
            const session = item.ticketType.session;
            const startAt = session?.startAt || item.ticketType.event.startAt;
            const seat = ticket.seat ? `${ticket.seat.rowLabel}${ticket.seat.seatNumber}` : "";
            ticketIndex += 1;
            sections.push(renderTicketCard({
                eventName: item.ticketType.event.name,
                ticketTypeName: item.ticketType.name,
                ticketCode: ticket.ticketCode,
                sessionText: new Date(startAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }),
                dateText: new Date(startAt).toLocaleDateString("vi-VN", {
                    weekday: "long", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh",
                }),
                timeText: new Date(startAt).toLocaleTimeString("vi-VN", {
                    hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh",
                }),
                zoneName: item.ticketType.zone?.name || "",
                seatLabel: seat,
                qrCid: cid,
                badge: totalTickets > 1 ? `Vé ${ticketIndex}/${totalTickets}` : "",
            }));
        }
    }
    const link = `${frontendUrl()}/orders/${encodeURIComponent(order.id)}`;
    const totalAmount = Number(order.totalAmount || 0);
    const firstItem = order.orderItems[0];
    const event = firstItem.ticketType.event;
    const session = firstItem.ticketType.session;
    const startAt = session?.startAt || event.startAt;
    const tz = { timeZone: "Asia/Ho_Chi_Minh" };
    const eventDate = new Date(startAt).toLocaleDateString("vi-VN", {
        weekday: "long", day: "2-digit", month: "2-digit", year: "numeric", ...tz,
    });
    const eventTime = new Date(startAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", ...tz });
    const buyerName = order.user.profile?.fullName || "";
    const buyerPhone = order.user.profile?.phone || "";

    const payment = order.payments?.find((item) => item.status === "SUCCESS") || order.payments?.[0] || null;
const METHOD_LABEL = {
    MOMO: "Ví MoMo", VNPAY: "VNPAY", ZALOPAY: "ZaloPay", CASH: "Tiền mặt",
    SEPAY: "Chuyển khoản ngân hàng (SePay)", WALLET: "Ví điện tử VTicket",
};
    const paidAt = payment?.paidAt || order.updatedAt;

    // Banner sự kiện
    const bannerHtml = event.bannerUrl
        ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;">
             <tr>
               <td style="padding:0;">
                 <img src="${escapeHtml(event.bannerUrl)}" alt="${escapeHtml(event.name)}" width="536" style="display:block;width:100%;max-width:536px;height:auto;border-radius:12px;" />
               </td>
             </tr>
           </table>`
        : "";

    // Thông tin sự kiện
    const eventInfoHtml = renderInfoTable({
        headingVi: "Thông tin sự kiện",
        headingEn: "Event Information",
        rows: [
            ["Sự kiện", escapeHtml(event.name)],
            ["Thời gian", `${escapeHtml(eventDate)} · ${escapeHtml(eventTime)}`],
            ["Địa điểm", escapeHtml(event.location || "Chưa cập nhật")],
            ["Mã đơn hàng", escapeHtml(order.orderCode), { mono: true }],
        ],
    });

    // Thông tin người nhận vé
    const recipientHtml = renderInfoTable({
        headingVi: "Thông tin người nhận vé",
        headingEn: "Ticket Pick Up Information",
        rows: [
            ["Họ tên", escapeHtml(buyerName || "Quý khách")],
            ["Số điện thoại", escapeHtml(buyerPhone || "Chưa cập nhật")],
            ["Email", escapeHtml(order.user.email)],
        ],
        footerHtml: `<p style="margin:12px 0 0;padding-top:10px;border-top:1px solid ${BRAND.border};font-size:12px;line-height:1.6;color:${BRAND.muted};">
            Nhận vé online qua email • Receive tickets online via email
          </p>`,
    });

    // Khu vực / ghế theo từng hạng vé
    const zoneRows = [];
    for (const item of order.orderItems) {
        const seatNames = item.tickets
            .map((ticket) => (ticket.seat ? `${ticket.seat.rowLabel}${ticket.seat.seatNumber}` : ""))
            .filter(Boolean);
        zoneRows.push([
            "Hạng vé / Zone",
            `${escapeHtml(item.ticketType.name)} (${escapeHtml(item.ticketType.zone?.name || "Khu vực chung")})`,
        ]);
        zoneRows.push([
            "Số ghế / Seat",
            seatNames.length ? escapeHtml(seatNames.join(", ")) : "Không chỉ định ghế",
            { mono: seatNames.length > 0 },
        ]);
        zoneRows.push(["Đơn giá / Price", formatMoney(item.unitPrice), { tone: BRAND.primary }]);
    }
    const zoneHtml = renderInfoTable({
        headingVi: "Thông tin khu vực",
        headingEn: "Zone Information",
        rows: zoneRows,
    });

    // Thanh toán
    const paymentRows = [["Tạm tính / Subtotal", formatMoney(totalAmount)]];
    paymentRows.push(["Số lượng vé / Tickets", `${totalTickets} vé`]);
    if (payment) {
        paymentRows.push(["Hình thức thanh toán / Method", escapeHtml(METHOD_LABEL[payment.method] || payment.method)]);
        paymentRows.push(["Mã giao dịch / Transaction", escapeHtml(payment.transactionCode || "—"), { mono: true }]);
        paymentRows.push(["Ngày giao dịch / Paid at", new Date(paidAt).toLocaleString("vi-VN", tz)]);
    }
    paymentRows.push(["Trạng thái / Status", `<span style="color:#059669;">Thành công · Success</span>`]);
    const paymentHtml = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;background:#ffffff;border:1px solid #E2E8F0;border-radius:12px;">
        <tr>
          <td style="padding:16px 18px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="vertical-align:top;">
                  <div style="font-size:14px;font-weight:700;color:${BRAND.ink};">Thông tin thanh toán</div>
                  <div style="margin-top:1px;font-size:11px;color:#94A3B8;">Payment Information</div>
                </td>
                <td align="right" style="vertical-align:top;font-size:18px;font-weight:800;color:#DC2626;">${formatMoney(totalAmount)}</td>
              </tr>
            </table>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px;padding-top:6px;border-top:1px solid ${BRAND.border};">
              ${paymentRows.map(([label, value, options = {}]) => `<tr>
                <td style="padding:7px 0;font-size:12px;color:${BRAND.muted};vertical-align:top;width:48%;">${escapeHtml(label)}</td>
                <td style="padding:7px 0 7px 12px;font-size:13px;font-weight:600;color:${BRAND.ink};text-align:right;vertical-align:top;${options.mono ? "font-family:Consolas,Menlo,monospace;" : ""}${options.tone ? `color:${options.tone};` : ""}">${value}</td>
              </tr>`).join("")}
            </table>
          </td>
        </tr>
      </table>`;

    const contentHtml = `
        <p style="margin:0 0 6px;font-size:15px;color:#0F172A;">Xin chào <strong>${escapeHtml(buyerName || "Quý khách")}</strong>,</p>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#334155;">
            Cảm ơn bạn đã mua vé tại VTicket. Đơn hàng <strong>${escapeHtml(order.orderCode)}</strong> đã được thanh toán thành công.
            Vé điện tử của bạn ở bên dưới — vui lòng xuất trình mã QR tại cổng soát vé.
        </p>
        ${bannerHtml}
        ${eventInfoHtml}
        ${recipientHtml}
        ${sections.join("")}
        ${zoneHtml}
        ${paymentHtml}
        <p style="margin:4px 0 18px;font-size:13px;line-height:1.6;color:#64748B;">
            Vui lòng không chia sẻ mã QR cho bất kỳ ai. Nếu bạn cần hỗ trợ, hãy liên hệ ban tổ chức hoặc bộ phận chăm sóc khách hàng của VTicket!
        </p>
        ${renderButton({ href: link, label: "Xem chi tiết đơn hàng" })}
        <p style="margin:20px 0 0;font-size:14px;color:#334155;">Trân trọng,</p>
        <p style="margin:2px 0 0;font-size:14px;font-weight:700;color:#0F172A;">Đội ngũ VTicket</p>
    `;
    return {
        to: order.user.email,
        subject: `[VTicket] Vé điện tử cho đơn hàng ${order.orderCode}`,
        html: renderEmailLayout({
            title: "Đặt vé thành công",
            preheader: `Vé điện tử cho đơn hàng ${order.orderCode} đã sẵn sàng.`,
            contentHtml,
        }),
        attachments,
        messageId: `<ticket-${order.id}@vticket>`,
    };
}

export function createTicketEmailProcessor({ prisma, emailService }) {
    return async (job) => {
        const orderId = job.data.orderId;
        if (typeof orderId !== "string" || !/^[a-f\d]{24}$/i.test(orderId)) {
            throw new UnrecoverableError("Mã đơn hàng không hợp lệ");
        }
        const delivery = await prisma.ticketEmailDelivery.findUnique({ where: { orderId } });
        if (!delivery) throw new UnrecoverableError("Không tìm thấy yêu cầu gửi vé");
        if (["SENT", "FAILED", "REVIEW_REQUIRED"].includes(delivery.status)) return;
        if (delivery.status === "SENDING") {
            await prisma.ticketEmailDelivery.updateMany({
                where: { orderId, status: "SENDING" },
                data: { status: "REVIEW_REQUIRED", lastError: "SMTP_RESULT_UNKNOWN" },
            });
            throw new UnrecoverableError("Kết quả gửi thư không xác định; cần đối soát");
        }
        if (!["PENDING", "RETRY_REQUESTED"].includes(delivery.status)) throw new UnrecoverableError("Trạng thái gửi vé không hợp lệ");

        const finalAttempt = job.attemptsMade + 1 >= (job.opts.attempts || 1);
        let message;
        try {
            message = await prepareEmail(prisma, orderId);
        } catch (error) {
            if (finalAttempt) await prisma.ticketEmailDelivery.updateMany({
                where: { orderId, status: { in: ["PENDING", "RETRY_REQUESTED"] } },
                data: { status: "FAILED", lastError: "PREPARATION_FAILED" },
            });
            throw error;
        }
        const claimed = await prisma.ticketEmailDelivery.updateMany({
            where: { orderId, status: { in: ["PENDING", "RETRY_REQUESTED"] } },
            data: { status: "SENDING", lastError: null },
        });
        if (claimed.count !== 1) throw new UnrecoverableError("Yêu cầu gửi vé đã được xử lý");

        try {
            await emailService.sendTicketEmail(message);
        } catch (error) {
            const rejected = Number.isInteger(error.responseCode) && error.responseCode >= 400 && error.responseCode < 600;
            const safeToRetry = rejected || error.code === "SMTP_NOT_CONFIGURED";
            await prisma.ticketEmailDelivery.updateMany({
                where: { orderId, status: "SENDING" },
                data: {
                    status: safeToRetry ? (finalAttempt ? "FAILED" : "PENDING") : "REVIEW_REQUIRED",
                    lastError: error.code === "SMTP_NOT_CONFIGURED" ? "SMTP_NOT_CONFIGURED" : safeToRetry ? "SMTP_REJECTED" : "SMTP_RESULT_UNKNOWN",
                },
            });
            if (!safeToRetry) throw new UnrecoverableError("Kết quả gửi thư không xác định; cần đối soát");
            throw error;
        }
        const sent = await prisma.ticketEmailDelivery.updateMany({
            where: { orderId, status: "SENDING" },
            data: { status: "SENT", lastError: null },
        });
        if (sent.count !== 1) throw new UnrecoverableError("Không thể xác nhận trạng thái gửi vé");
    };
}
