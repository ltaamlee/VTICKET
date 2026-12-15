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

    // Thống kê nhanh cho trang hỗ trợ.
    async getStats() {
        const [total, sent, failed, last7Days] = await Promise.all([
            prisma.supportEmail.count(),
            prisma.supportEmail.count({ where: { status: "SENT" } }),
            prisma.supportEmail.count({ where: { status: "FAILED" } }),
            prisma.supportEmail.count({
                where: {
                    createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
                },
            }),
        ]);

        return { total, sent, failed, last7Days };
    }
}

module.exports = new AdminSupportService();
