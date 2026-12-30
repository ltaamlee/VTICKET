import QRCode from "qrcode";
import { UnrecoverableError } from "bullmq";
import emailTemplates from "../shared/emailTemplates.js";
import onlineMeeting from "../shared/onlineMeeting.js";

const { extractOnlineMeetingUrl, stripOnlineMeetingUrl } = onlineMeeting;

/**
 * Link tham gia trực tuyến của sự kiện kèm vé.
 * Ưu tiên trường onlineMeetingUrl đã lưu; với dữ liệu cũ link còn nằm
 * trong ô location (BTC dán vào địa điểm) thì tự trích xuất để vé
 * gửi qua email không bao giờ thiếu link khi sự kiện là trực tuyến.
 */
function resolveOnlineMeetingUrl(event) {
    if (!event) return "";
    if (event.onlineMeetingUrl) return event.onlineMeetingUrl;
    const location = String(event.location || "");
    const isOnline =
        event.eventType === "ONLINE" ||
        ["online", "trực tuyến", "zoom", "meet"].some((keyword) =>
            location.toLowerCase().includes(keyword)
        );
    if (!isOnline) return "";
    return extractOnlineMeetingUrl(location) || "";
}

function publicLocationText(event, meetingUrl) {
    const location = String(event?.location || "").trim();
    if (!meetingUrl) return location;
    // Đã có link riêng thì không để link lặp lại trong dòng địa điểm.
    return stripOnlineMeetingUrl(location) || "Trực tuyến";
}
import { QUEUE_NAME, enqueueTicketEmail, AUTO_RECOVERY_COOLDOWN_MS, STALLED_SENDING_MS } from "./ticketEmail.queue.mjs";

function isUnclassifiedSmtpError(error) {
    if (!error || typeof error !== "object") return false;
    if (Number.isInteger(error.responseCode) && error.responseCode >= 400 && error.responseCode < 600) return false;
    if (["SMTP_NOT_CONFIGURED", "ECONNRESET", "ETIMEDOUT", "ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN", "EPIPE", "ESOCKET"].includes(error.code)) return false;
    return true;
}

async function requeueDelivery(queue, record) {
    const existingJob = await queue.getJob(`order-${record.orderId}`);
    const state = existingJob && await existingJob.getState();
    if (state === "waiting" || state === "delayed" || state === "active" || state === "prioritized") return;
    if (state === "failed") {
        await existingJob.retry("failed", { resetAttemptsMade: true, resetAttemptsStarted: true });
        return;
    }
    if (state === "completed") await existingJob.remove();
    try {
        await enqueueTicketEmail(queue, record.orderId);
    } catch (error) {
        if (error?.message !== "Job already exists") throw error;
    }
}

const {
    BRAND,
    escapeHtml,
    formatVND,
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
            const session = item.ticketType.session;
            const startAt = session?.startAt || item.ticketType.event.startAt;
            const zoneCode = item.ticketType.zone?.code || item.ticketType.zone?.name || "";
            const seat = ticket.seat
                ? [zoneCode, `${ticket.seat.rowLabel}${ticket.seat.seatNumber}`].filter(Boolean).join(" · ")
                : "";
            const meetingUrl = resolveOnlineMeetingUrl(item.ticketType.event);
            const isOnline = Boolean(meetingUrl) || item.ticketType.event.eventType === "ONLINE";
            let cid = null;
            if (!isOnline) {
                cid = `ticket-${ticket.id}@vticket`;
                attachments.push({
                    filename: `${ticket.ticketCode}.png`,
                    content: await QRCode.toBuffer(ticket.qrToken),
                    cid,
                });
            }
            ticketIndex += 1;
            sections.push(renderTicketCard({
                eventName: item.ticketType.event.name,
                ticketTypeName: item.ticketType.name,
                ticketCode: ticket.ticketCode,
                dateText: new Date(startAt).toLocaleDateString("vi-VN", {
                    weekday: "long", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh",
                }),
                timeText: new Date(startAt).toLocaleTimeString("vi-VN", {
                    hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh",
                }),
                zoneName: zoneCode,
                seatLabel: seat,
                locationName: publicLocationText(item.ticketType.event, meetingUrl),
                onlineMeetingUrl: meetingUrl,
                imageUrl: isOnline ? "" : item.ticketType.event.thumbnailUrl || "",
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

    const meetingUrl = resolveOnlineMeetingUrl(event);
    const onlineHtml = meetingUrl
        ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;background:#EFF6FF;border:1px solid #BFDBFE;border-radius:8px;">
             <tr>
               <td style="padding:16px 18px;">
                 <div style="font-size:12px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;color:#1D4ED8;">Tham gia sự kiện trực tuyến</div>
                 <p style="margin:8px 0 0;font-size:14px;line-height:1.6;color:#334155;">Bấm nút bên dưới hoặc mở link sau để tham dự đúng thời gian diễn ra sự kiện. Hãy lưu email này để không thất lạc link.</p>
                 <p style="margin:10px 0 0;word-break:break-all;"><a href="${escapeHtml(meetingUrl)}" style="font-size:14px;font-weight:700;color:#1D4ED8;">${escapeHtml(meetingUrl)}</a></p>
                 ${renderButton({ href: meetingUrl, label: "Tham gia sự kiện ngay" })}
               </td>
             </tr>
           </table>`
        : "";

    // Thông tin sự kiện (link trực tuyến còn nằm trong từng thẻ vé ở dưới)
    const eventInfoRows = [
        ["Sự kiện", escapeHtml(event.name)],
        ["Thời gian", `${escapeHtml(eventDate)} · ${escapeHtml(eventTime)}`],
        ["Địa điểm", escapeHtml(publicLocationText(event, meetingUrl) || "Chưa cập nhật")],
        ["Mã đơn hàng", escapeHtml(order.orderCode), { mono: true }],
    ];
    if (meetingUrl) {
        eventInfoRows.push(["Link tham gia", `<a href="${escapeHtml(meetingUrl)}" style="color:#1D4ED8;font-weight:700;word-break:break-all;">${escapeHtml(meetingUrl)}</a>`]);
    }
    const eventInfoHtml = renderInfoTable({
        heading: "Thông tin sự kiện",
        rows: eventInfoRows,
    });

    // Thông tin người nhận vé
    const recipientHtml = renderInfoTable({
        heading: "Người nhận vé",
        rows: [
            ["Họ tên", escapeHtml(buyerName || "Quý khách")],
            ["Số điện thoại", escapeHtml(buyerPhone || "Chưa cập nhật")],
            ["Email", escapeHtml(order.user.email)],
        ],
    });

    // Thanh toán
    const paymentRows = [["Số lượng vé", `${totalTickets} vé`]];
    if (payment) {
        paymentRows.push(["Hình thức", escapeHtml(METHOD_LABEL[payment.method] || payment.method)]);
        paymentRows.push(["Mã giao dịch", escapeHtml(payment.transactionCode || "—"), { mono: true }]);
        paymentRows.push(["Thời điểm", new Date(paidAt).toLocaleString("vi-VN", tz)]);
    }
    paymentRows.push(["Trạng thái", `<span style="color:#059669;">Đã thanh toán</span>`]);
    const paymentHtml = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;background:#ffffff;border:1px solid ${BRAND.border};border-radius:8px;">
        <tr>
          <td style="padding:16px 18px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="vertical-align:top;">
                  <div style="font-size:12px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;color:${BRAND.muted};">Thanh toán</div>
                </td>
                <td align="right" style="vertical-align:top;font-size:18px;font-weight:700;color:${BRAND.ink};">${formatVND(totalAmount)}</td>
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
            ${meetingUrl
                ? "Đây là sự kiện trực tuyến — vui lòng tham dự qua link bên dưới. Giữ lại mã vé trong email này để đối chiếu khi cần."
                : "Vui lòng xuất trình mã QR tại cổng soát vé."}
        </p>
        ${bannerHtml}
        ${onlineHtml}
        ${eventInfoHtml}
        ${recipientHtml}
        ${sections.join("")}
        ${paymentHtml}
        ${meetingUrl ? "" : `<p style="margin:4px 0 18px;font-size:13px;line-height:1.6;color:#64748B;">
            Vui lòng không chia sẻ mã QR cho bất kỳ ai. Nếu bạn cần hỗ trợ, hãy liên hệ ban tổ chức hoặc bộ phận chăm sóc khách hàng của VTicket!
        </p>`}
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

export function createTicketEmailProcessor({ prisma, emailService, queue = null }) {
    return async (job) => {
        const orderId = job.data.orderId;
        if (typeof orderId !== "string" || !/^[a-f\d]{24}$/i.test(orderId)) {
            throw new UnrecoverableError("Mã đơn hàng không hợp lệ");
        }
        const delivery = await prisma.ticketEmailDelivery.findUnique({ where: { orderId } });
        if (!delivery) throw new UnrecoverableError("Không tìm thấy yêu cầu gửi vé");
        if (["SENT", "FAILED"].includes(delivery.status)) return;

        // Trạng thái cần đối soát trước đây có thể do job bị stall khi đang SENDING.
        // Cho phép tự khôi phục có giới hạn thay vì kẹt vĩnh viễn.
        if (delivery.status === "REVIEW_REQUIRED") {
            const eligible = delivery.lastError === "SMTP_RESULT_UNKNOWN" &&
                Date.now() - delivery.updatedAt.getTime() >= AUTO_RECOVERY_COOLDOWN_MS;
            if (!eligible || !queue) return;
            const reclaimed = await prisma.ticketEmailDelivery.updateMany({
                where: { id: delivery.id, status: "REVIEW_REQUIRED", lastError: "SMTP_RESULT_UNKNOWN" },
                data: { status: "RETRY_REQUESTED", lastError: null },
            });
            if (reclaimed.count === 1) {
                await requeueDelivery(queue, delivery);
            }
            return;
        }

        if (delivery.status === "SENDING") {
            const stale = Date.now() - delivery.updatedAt.getTime() >= STALLED_SENDING_MS;
            if (stale && queue) {
                await prisma.ticketEmailDelivery.updateMany({
                    where: { id: delivery.id, status: "SENDING" },
                    data: { status: "RETRY_REQUESTED", lastError: null },
                });
                await requeueDelivery(queue, delivery);
            } else {
                await prisma.ticketEmailDelivery.updateMany({
                    where: { id: delivery.id, status: "SENDING" },
                    data: { status: "REVIEW_REQUIRED", lastError: "SMTP_RESULT_UNKNOWN" },
                });
            }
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
            const transient = ["ECONNRESET", "ETIMEDOUT", "ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN", "EPIPE", "ESOCKET"].includes(error.code) ||
                isUnclassifiedSmtpError(error);
            const safeToRetry = rejected || transient || error.code === "SMTP_NOT_CONFIGURED";
            const status = safeToRetry
                ? (finalAttempt || error.code === "SMTP_NOT_CONFIGURED" ? "FAILED" : "PENDING")
                : "REVIEW_REQUIRED";
            await prisma.ticketEmailDelivery.updateMany({
                where: { orderId, status: "SENDING" },
                data: {
                    status,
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
