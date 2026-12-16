/**
 * Admin Support Service - Hỗ trợ khách hàng qua email.
 *
 * Luồng:
 *  - Admin tìm người dùng (dùng lại /admin/users).
 *  - Admin soạn email hỗ trợ -> gửi qua SMTP -> lưu bản ghi SupportEmail
 *    để xem lại lịch sử (kể cả khi gửi thất bại).
 */

const prisma = require("../../config/prisma");
const { resolvePageSize } = require("../../shared/pageSize");
const {
    BadRequestException,
    NotFoundException,
} = require("../../exceptions");
const emailService = require("../../shared/email.service");

// Cho phép các thẻ định dạng cơ bản từ trình soạn thảo; bỏ script/iframe/event handler.
function sanitizeHtml(input) {
    return String(input || "")
        .replace(/<\s*(script|style|iframe|object|embed|form|input|textarea|select|button)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
        .replace(/<\s*(script|style|iframe|object|embed|form|input|textarea|select|button)[^>]*\/?\s*>/gi, "")
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
        .replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, "$1=\"#\"");
}

function stripHtml(html) {
    return String(html || "")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

class AdminSupportService {
    // Lịch sử email hỗ trợ đã gửi (phân trang, tìm theo người nhận / tiêu đề).
    async listEmails({ page = 1, keyword = "", status = "" } = {}) {
        const currentPage = Math.max(1, Number(page) || 1);
        const pageSize = await resolvePageSize();
        const skip = (currentPage - 1) * pageSize;

        const searchKeyword = typeof keyword === "string" ? keyword.trim() : "";
        const where = {};

        if (searchKeyword) {
            where.OR = [
                { recipientEmail: { contains: searchKeyword, mode: "insensitive" } },
                { subject: { contains: searchKeyword, mode: "insensitive" } },
                {
                    recipient: {
                        OR: [
                            { email: { contains: searchKeyword, mode: "insensitive" } },
                            { username: { contains: searchKeyword, mode: "insensitive" } },
                        ],
                    },
                },
            ];
        }

        if (["SENT", "FAILED"].includes(status)) {
            where.status = status;
        }

        const [items, total] = await Promise.all([
            prisma.supportEmail.findMany({
                where,
                skip,
                take: pageSize,
                orderBy: { createdAt: "desc" },
                include: {
                    recipient: {
                        select: {
                            id: true,
                            email: true,
                            username: true,
                            role: { select: { roleName: true } },
                            profile: { select: { fullName: true } },
                        },
                    },
                    sender: {
                        select: { id: true, email: true, username: true },
                    },
                },
            }),
            prisma.supportEmail.count({ where }),
        ]);

        // Không trả về toàn bộ HTML trong danh sách (chỉ gửi đoạn tóm tắt).
        const emails = items.map((item) => ({
            ...item,
            contentHtml: undefined,
            preview: stripHtml(item.contentHtml).slice(0, 160),
        }));

        return {
            emails,
            pagination: {
                currentPage,
                pageSize,
                total,
                totalPages: Math.max(1, Math.ceil(total / pageSize)),
            },
        };
    }

    // Chi tiết một email đã gửi.
    async getEmailDetail(emailId) {
        const email = await prisma.supportEmail.findUnique({
            where: { id: emailId },
            include: {
                recipient: {
                    select: {
                        id: true,
                        email: true,
                        username: true,
                        profile: { select: { fullName: true } },
                    },
                },
                sender: {
                    select: { id: true, email: true, username: true },
                },
            },
        });

        if (!email) {
            throw new NotFoundException("Không tìm thấy email hỗ trợ");
        }

        return email;
    }

    // Gửi email hỗ trợ tới một người dùng.
    async sendEmail(senderId, { recipientId, subject, contentHtml } = {}) {
        if (!recipientId) {
            throw new BadRequestException("Vui lòng chọn người nhận");
        }

        const normalizedSubject = typeof subject === "string" ? subject.trim() : "";
        if (!normalizedSubject) {
            throw new BadRequestException("Tiêu đề email không được để trống");
        }
        if (normalizedSubject.length > 200) {
            throw new BadRequestException("Tiêu đề email tối đa 200 ký tự");
        }

        const safeHtml = sanitizeHtml(contentHtml);
        if (!stripHtml(safeHtml)) {
            throw new BadRequestException("Nội dung email không được để trống");
        }

        const recipient = await prisma.user.findUnique({
            where: { id: recipientId },
            select: {
                id: true,
                email: true,
                profile: { select: { fullName: true } },
            },
        });

        if (!recipient) {
            throw new NotFoundException("Không tìm thấy người nhận");
        }
        if (!recipient.email) {
            throw new BadRequestException("Người nhận chưa có địa chỉ email");
        }

        const sender = await prisma.user.findUnique({
            where: { id: senderId },
            select: { username: true, email: true },
        });

        const adminName = sender?.username
            ? `Bộ phận hỗ trợ ${sender.username}`
            : "Đội ngũ VTicket";

        let status = "SENT";
        let errorMessage = null;

        try {
            await emailService.sendSupportEmail({
                to: recipient.email,
                subject: normalizedSubject,
                contentHtml: safeHtml,
                adminName,
            });
        } catch (error) {
            status = "FAILED";
            errorMessage = error.code || error.message || "Gửi email thất bại";
        }

        const saved = await prisma.supportEmail.create({
            data: {
                recipientId: recipient.id,
                recipientEmail: recipient.email,
                senderId,
                subject: normalizedSubject,
                contentHtml: safeHtml,
                status,
                errorMessage,
            },
        });

        if (status === "FAILED") {
            const error = new BadRequestException(
                errorMessage === "SMTP_NOT_CONFIGURED"
                    ? "Chưa cấu hình SMTP để gửi email hỗ trợ"
                    : "Gửi email thất bại, vui lòng thử lại"
            );
            error.supportEmailId = saved.id;
            throw error;
        }

        return {
            id: saved.id,
            status,
            recipientEmail: recipient.email,
            recipientName: recipient.profile?.fullName || null,
            createdAt: saved.createdAt,
        };
    }

    // Thống kê cho trang hỗ trợ (dữ liệu chính là SupportTicket, email chỉ là kênh gửi).
    async getStats() {
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const active = { deletedAt: null };
        const [
            sent,
            failed,
            last7Days,
            openTickets,
            inProgressTickets,
            resolvedTickets,
            closedTickets,
            unreadTickets,
            trashedTickets,
            starredTickets,
        ] = await Promise.all([
            prisma.supportEmail.count({ where: { status: "SENT" } }),
            prisma.supportEmail.count({ where: { status: "FAILED" } }),
            prisma.supportEmail.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
            prisma.supportTicket.count({ where: { ...active, status: "OPEN" } }),
            prisma.supportTicket.count({ where: { ...active, status: "IN_PROGRESS" } }),
            prisma.supportTicket.count({ where: { ...active, status: "RESOLVED" } }),
            prisma.supportTicket.count({ where: { ...active, status: "CLOSED" } }),
            prisma.supportTicket.count({ where: { ...active, readAt: null } }),
            prisma.supportTicket.count({ where: { deletedAt: { not: null } } }),
            prisma.supportTicket.count({ where: { ...active, isStarred: true } }),
        ]);

        const incoming = openTickets + inProgressTickets + resolvedTickets + closedTickets;
        const handled = resolvedTickets + closedTickets;

        return {
            // Toàn bộ email trong hệ thống (cả gửi đi lẫn nhận về).
            total: sent + failed + incoming,
            sent,
            failed,
            last7Days,
            incoming,
            tickets: {
                total: incoming,
                open: openTickets,
                inProgress: inProgressTickets,
                resolved: resolvedTickets,
                closed: closedTickets,
                // Đã gửi phản hồi / đã giải quyết.
                sent: handled,
                // Còn phải xử lý.
                pending: openTickets + inProgressTickets,
                unread: unreadTickets,
                trashed: trashedTickets,
                starred: starredTickets,
            },
        };
    }

    // ===== Yêu cầu hỗ trợ NGƯỜI DÙNG gửi lên (SupportTicket) =====
    // Đây là hộp thư đến: các phiếu do form CSKH / chatbot tạo, chưa từng nằm
    // trong bảng SupportEmail (bảng đó chỉ lưu email admin gửi đi).
    async listTickets({ page = 1, keyword = "", status = "", folder = "INBOX" } = {}) {
        const currentPage = Math.max(1, Number(page) || 1);
        const pageSize = await resolvePageSize();
        const skip = (currentPage - 1) * pageSize;

        const searchKeyword = typeof keyword === "string" ? keyword.trim() : "";
        const where = {};

        // Folder kiểu Gmail: thùng rác tách riêng, còn lại đều đã xóa mềm.
        if (folder === "TRASH") {
            where.deletedAt = { not: null };
        } else {
            where.deletedAt = null;
            if (folder === "UNREAD") {
                where.readAt = null;
            } else if (folder === "STARRED") {
                where.isStarred = true;
            } else if (folder === "SENT") {
                where.status = { in: ["RESOLVED", "CLOSED"] };
            }
        }

        if (searchKeyword) {
            const or = [
                { name: { contains: searchKeyword, mode: "insensitive" } },
                { email: { contains: searchKeyword, mode: "insensitive" } },
                { subject: { contains: searchKeyword, mode: "insensitive" } },
                { message: { contains: searchKeyword, mode: "insensitive" } },
            ];
            // Tìm theo mã ObjectId: chỉ thêm điều kiện khi từ khóa đúng dạng
            // ObjectId (24 ký tự hex) hoặc là hậu tố mã hiển thị (#XXXXXX).
            // Prisma/Mongo sẽ lỗi Malformed ObjectID nếu contains trên field id.
            const hexId = searchKeyword.replace(/^#/, "");
            if (/^[0-9a-fA-F]{24}$/.test(hexId)) {
                or.push({ id: hexId });
            } else if (/^[0-9a-fA-F]{4,6}$/.test(hexId)) {
                // Mã hiển thị là 6 ký tự cuối của id: không lọc bằng Prisma được
                // trên Mongo nên bỏ qua, tìm theo các field text ở trên.
            }
            where.OR = or;
        }

        if (status === "PENDING") {
            where.status = { in: ["OPEN", "IN_PROGRESS"] };
        } else if (["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].includes(status)) {
            where.status = status;
        }

        const [items, total] = await Promise.all([
            prisma.supportTicket.findMany({
                where,
                skip,
                take: pageSize,
                orderBy: { createdAt: "desc" },
                include: {
                    replies: { orderBy: { createdAt: "asc" }, select: { id: true } },
                    user: { select: { id: true, email: true, username: true, profile: { select: { fullName: true } } } },
                    event: { select: { id: true, name: true } },
                },
            }),
            prisma.supportTicket.count({ where }),
        ]);

        const tickets = items.map(({ replies, ...ticket }) => ({
            ...ticket,
            replyCount: replies?.length || 0,
            preview: String(ticket.message || "").replace(/\s+/g, " ").trim().slice(0, 160),
        }));

        return {
            tickets,
            pagination: {
                currentPage,
                pageSize,
                total,
                totalPages: Math.max(1, Math.ceil(total / pageSize)),
            },
        };
    }

    // Chi tiết một phiếu hỗ trợ kèm lịch sử trao đổi (phản hồi đã lưu trong DB).
    async getTicketDetail(ticketId) {
        const ticket = await prisma.supportTicket.findUnique({
            where: { id: ticketId },
            include: {
                user: {
                    select: {
                        id: true, email: true, username: true,
                        role: { select: { roleName: true } },
                        profile: { select: { fullName: true, phone: true } },
                    },
                },
                event: { select: { id: true, name: true } },
                replies: {
                    orderBy: { createdAt: "asc" },
                    include: { sender: { select: { id: true, email: true, username: true } } },
                },
            },
        });
        if (!ticket) {
            throw new NotFoundException("Không tìm thấy yêu cầu hỗ trợ");
        }
        return ticket;
    }

    // Mở thư = đã đọc (không đổi trạng thái xử lý).
    async markTicketRead(ticketId) {
        const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
        if (!ticket) throw new NotFoundException("Không tìm thấy yêu cầu hỗ trợ");
        if (ticket.readAt) return ticket;
        return prisma.supportTicket.update({
            where: { id: ticketId },
            data: { readAt: new Date() },
        });
    }

    // Bật/tắt sao quan trọng (kiểu Gmail).
    async setTicketStarred(ticketId, starred) {
        const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
        if (!ticket) throw new NotFoundException("Không tìm thấy yêu cầu hỗ trợ");
        return prisma.supportTicket.update({
            where: { id: ticketId },
            data: { isStarred: Boolean(starred) },
        });
    }

    // Xóa mềm / khôi phục.
    async setTicketDeleted(ticketId, deleted) {
        const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
        if (!ticket) throw new NotFoundException("Không tìm thấy yêu cầu hỗ trợ");
        return prisma.supportTicket.update({
            where: { id: ticketId },
            data: { deletedAt: deleted ? new Date() : null },
        });
    }

    // Cập nhật trạng thái xử lý phiếu.
    async updateTicketStatus(ticketId, status) {
        if (!["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].includes(status)) {
            throw new BadRequestException("Trạng thái không hợp lệ");
        }
        const existing = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
        if (!existing) {
            throw new NotFoundException("Không tìm thấy yêu cầu hỗ trợ");
        }
        return prisma.supportTicket.update({
            where: { id: ticketId },
            data: { status },
        });
    }

    /**
     * Phản hồi ticket: lưu vào DB trước, gửi email sau.
     * Chỉ khi email gửi thành công mới đánh dấu ticket RESOLVED (Đã gửi).
     */
    async replyToTicket(senderId, ticketId, { subject, contentHtml } = {}) {
        const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
        if (!ticket) throw new NotFoundException("Không tìm thấy yêu cầu hỗ trợ");
        if (ticket.deletedAt) throw new BadRequestException("Yêu cầu đã nằm trong thùng rác");

        const normalizedSubject = (typeof subject === "string" && subject.trim())
            ? subject.trim()
            : `Re: ${ticket.subject}`;
        if (normalizedSubject.length > 200) throw new BadRequestException("Tiêu đề tối đa 200 ký tự");

        const safeHtml = sanitizeHtml(contentHtml);
        if (!stripHtml(safeHtml)) throw new BadRequestException("Nội dung phản hồi không được để trống");

        const sender = await prisma.user.findUnique({
            where: { id: senderId },
            select: { username: true, email: true },
        });
        const adminName = sender?.username ? `Bộ phận hỗ trợ ${sender.username}` : "Đội ngũ VTicket";

        // 1) Lưu phản hồi vào DB trước (trạng thái gửi tạm thời PENDING).
        const saved = await prisma.supportEmail.create({
            data: {
                ticketId: ticket.id,
                recipientId: ticket.userId || null,
                recipientEmail: ticket.email,
                senderId,
                subject: normalizedSubject,
                contentHtml: safeHtml,
                status: "PENDING",
            },
        });

        // 2) Gửi email qua SMTP.
        try {
            const sentInfo = await emailService.sendSupportEmail({
                to: ticket.email,
                subject: normalizedSubject,
                contentHtml: safeHtml,
                adminName,
                replyTo: process.env.EMAIL_USER || undefined,
            });
            console.log(`[AdminSupport] Reply sent ticket=${ticket.id} to=${ticket.email} messageId=${sentInfo?.messageId || "(none)"}`);
        } catch (error) {
            const errorMessage = error.code || error.message || "Gửi email thất bại";
            console.error(`[AdminSupport] Reply FAILED ticket=${ticket.id} to=${ticket.email} error=${errorMessage}`);
            await prisma.supportEmail.update({ where: { id: saved.id }, data: { status: "FAILED", errorMessage } });
            // Gửi thất bại: phiếu quay về đang xử lý để thử lại.
            await prisma.supportTicket.update({ where: { id: ticket.id }, data: { status: "IN_PROGRESS", readAt: ticket.readAt || new Date() } });
            const err = new BadRequestException(
                errorMessage === "SMTP_NOT_CONFIGURED" ? "Chưa cấu hình SMTP để gửi email hỗ trợ" : "Gửi email thất bại, vui lòng thử lại"
            );
            err.supportEmailId = saved.id;
            throw err;
        }

        await prisma.supportEmail.update({ where: { id: saved.id }, data: { status: "SENT", errorMessage: null } });

        // 3) Gửi thành công -> Đã gửi (RESOLVED) + đã đọc.
        const updated = await prisma.supportTicket.update({
            where: { id: ticket.id },
            data: { status: "RESOLVED", readAt: ticket.readAt || new Date() },
        });

        return { id: saved.id, status: "SENT", ticket: updated, reply: saved };
    }
}

module.exports = new AdminSupportService();
