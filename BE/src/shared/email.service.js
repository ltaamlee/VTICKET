const nodemailer = require('nodemailer');
const {
    escapeHtml,
    renderEmailLayout,
    renderButton,
} = require('./emailTemplates');

class EmailService {
    constructor() {
        this.transporter = null;
        this.initTransporter();
    }

    initTransporter() {
        if (process.env.EMAIL_USER && process.env.EMAIL_PASSWORD) {
            this.transporter = nodemailer.createTransport({
                host: process.env.EMAIL_HOST || 'smtp.gmail.com',
                port: parseInt(process.env.EMAIL_PORT || '587', 10),
                secure: false,
                auth: {
                    user: process.env.EMAIL_USER,
                    pass: process.env.EMAIL_PASSWORD,
                },
            });
        }
    }

    async sendTicketEmail({ to, subject, html, attachments, messageId }) {
        if (!this.transporter) {
            const error = new Error("Chưa cấu hình SMTP để gửi vé");
            error.code = "SMTP_NOT_CONFIGURED";
            throw error;
        }
        return this.transporter.sendMail({
            from: `"VTicket" <${process.env.EMAIL_USER}>`,
            to,
            subject,
            html,
            attachments,
            messageId,
        });
    }

    /**
     * Send OTP verification email
     * @param {string} toEmail 
     * @param {string} otp 
     * @param {string} fullName 
     */
    async sendOtpEmail(toEmail, otp, fullName = 'Quý khách') {
        const subject = '[VTicket] Mã xác thực đăng ký tài khoản';
        const htmlContent = renderEmailLayout({
            title: 'Xác thực tài khoản VTicket',
            preheader: 'Mã OTP đăng ký tài khoản của bạn có hiệu lực trong 5 phút.',
            contentHtml: `
                <p style="margin:0 0 12px;font-size:14px;color:#334155;">Xin chào <strong>${escapeHtml(fullName)}</strong>,</p>
                <p style="margin:0 0 8px;font-size:14px;color:#334155;">Cảm ơn bạn đã đăng ký tài khoản tại VTicket. Mã xác thực (OTP) của bạn là:</p>
                <p style="margin:20px 0;text-align:center;">
                    <span style="display:inline-block;padding:14px 28px;font-size:30px;font-weight:700;letter-spacing:8px;color:#1D4ED8;background:#EFF6FF;border:1px solid #DBEAFE;border-radius:8px;">${escapeHtml(otp)}</span>
                </p>
                <p style="margin:0;font-size:13px;line-height:1.6;color:#64748B;">Mã OTP có hiệu lực trong vòng <strong>5 phút</strong>. Vui lòng không chia sẻ mã này cho bất kỳ ai.</p>
            `,
        });

        console.log(`[Email Service] OTP sent to ${toEmail}: ${otp} (Expires in 5 minutes)`);

        if (this.transporter) {
            try {
                await this.transporter.sendMail({
                    from: `"VTicket Support" <${process.env.EMAIL_USER}>`,
                    to: toEmail,
                    subject,
                    html: htmlContent,
                });
            } catch (error) {
                console.error('Error sending email via SMTP:', error.message);
            }
        }
    }

    /**
     * Send OTP email for forgot/reset password
     * @param {string} toEmail 
     * @param {string} otp 
     * @param {string} fullName 
     */
    async sendForgotPasswordEmail(toEmail, otp, fullName = 'Quý khách') {
        const subject = '[VTicket] Mã xác thực đặt lại mật khẩu';
        const htmlContent = renderEmailLayout({
            title: 'Đặt lại mật khẩu',
            preheader: 'Mã OTP đặt lại mật khẩu của bạn có hiệu lực trong 5 phút.',
            contentHtml: `
                <p style="margin:0 0 12px;font-size:14px;color:#334155;">Xin chào <strong>${escapeHtml(fullName)}</strong>,</p>
                <p style="margin:0 0 8px;font-size:14px;color:#334155;">Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản VTicket của bạn. Mã xác thực (OTP) của bạn là:</p>
                <p style="margin:20px 0;text-align:center;">
                    <span style="display:inline-block;padding:14px 28px;font-size:30px;font-weight:700;letter-spacing:8px;color:#B91C1C;background:#FEF2F2;border:1px solid #FECACA;border-radius:8px;">${escapeHtml(otp)}</span>
                </p>
                <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#64748B;">Mã OTP có hiệu lực trong vòng <strong>5 phút</strong>. Tuyệt đối không chia sẻ mã này cho bất kỳ ai.</p>
                <p style="margin:0;font-size:13px;line-height:1.6;color:#64748B;">Nếu bạn không gửi yêu cầu này, hãy bỏ qua email và mật khẩu của bạn vẫn được giữ nguyên an toàn.</p>
            `,
        });

        console.log(`[Email Service] Forgot password OTP sent to ${toEmail}: ${otp} (Expires in 5 minutes)`);

        if (this.transporter) {
            try {
                await this.transporter.sendMail({
                    from: `"VTicket Support" <${process.env.EMAIL_USER}>`,
                    to: toEmail,
                    subject,
                    html: htmlContent,
                });
            } catch (error) {
                console.error('Error sending email via SMTP:', error.message);
            }
        }
    }

    /**
     * Gửi thông báo chung qua email (kênh EMAIL của hệ thống thông báo).
     * @param {Object} params
     * @param {string} params.to - Email người nhận
     * @param {string} params.title - Tiêu đề thông báo
     * @param {string} params.body - Nội dung thông báo
     * @param {string} [params.link] - Link điều hướng
     * @param {Array<[string, string]>} [params.details] - Các dòng chi tiết (nhãn, giá trị)
     * @param {{ label: string, value: string, tone?: string }} [params.highlight] - Khối nổi bật
     * @returns {Promise<Object>} Kết quả gửi mail
     */
    async sendNotificationEmail({ to, title, body, link, details = [], highlight = null }) {
        if (!this.transporter) {
            const error = new Error("Chưa cấu hình SMTP để gửi thông báo");
            error.code = "SMTP_NOT_CONFIGURED";
            throw error;
        }

        const appUrl = process.env.FRONTEND_URL || "http://localhost:5173";
        const targetUrl = link
            ? `${appUrl}${link.startsWith("/") ? link : `/${link}`}`
            : "";
        const linkHtml = targetUrl
            ? renderButton({ href: targetUrl, label: "Xem chi tiết" })
            : "";

        const highlightHtml = highlight
            ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;">
                 <tr>
                   <td style="padding:16px 18px;">
                     <div style="font-size:11px;letter-spacing:0.6px;text-transform:uppercase;color:#94A3B8;">${escapeHtml(highlight.label)}</div>
                     <div style="margin-top:4px;font-size:22px;font-weight:800;color:${highlight.tone || "#0F172A"};">${escapeHtml(highlight.value)}</div>
                   </td>
                 </tr>
               </table>`
            : "";

        const detailsHtml = details.length
            ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;background:#ffffff;border:1px solid #E2E8F0;border-radius:12px;">
                 <tr>
                   <td style="padding:6px 18px;">
                     <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                       ${details.map(([label, value]) => `<tr>
                         <td style="padding:10px 0;font-size:12px;color:#64748B;vertical-align:top;width:40%;border-bottom:1px solid #F1F5F9;">${escapeHtml(label)}</td>
                         <td style="padding:10px 0 10px 12px;font-size:13px;font-weight:600;color:#0F172A;text-align:right;vertical-align:top;border-bottom:1px solid #F1F5F9;">${value}</td>
                       </tr>`).join("")}
                     </table>
                   </td>
                 </tr>
               </table>`
            : "";

        const htmlContent = renderEmailLayout({
            title,
            preheader: body,
            contentHtml: `
                <p style="margin:0 0 20px;font-size:14px;line-height:1.7;color:#334155;">${escapeHtml(body)}</p>
                ${highlightHtml}
                ${detailsHtml}
                ${linkHtml}
                <p style="margin:20px 0 0;font-size:14px;color:#334155;">Trân trọng,</p>
                <p style="margin:2px 0 0;font-size:14px;font-weight:700;color:#0F172A;">Đội ngũ VTicket</p>
            `,
        });

        return this.transporter.sendMail({
            from: `"VTicket" <${process.env.EMAIL_USER}>`,
            to,
            subject: `[VTicket] ${title}`,
            html: htmlContent,
        });
    }

    /**
     * Gửi email hỗ trợ do Admin soạn cho người dùng.
     * Nội dung là HTML do Admin nhập (đã sanitize ở tầng controller).
     */
    async sendSupportEmail({ to, subject, contentHtml, adminName = "Đội ngũ VTicket", replyTo }) {
        if (!this.transporter) {
            const error = new Error("Chưa cấu hình SMTP để gửi email hỗ trợ");
            error.code = "SMTP_NOT_CONFIGURED";
            throw error;
        }

        const htmlContent = renderEmailLayout({
            title: subject,
            preheader: "Phản hồi từ bộ phận hỗ trợ VTicket.",
            contentHtml: `
                <p style="margin:0 0 16px;font-size:14px;color:#334155;">Xin chào,</p>
                <div style="margin:0 0 20px;font-size:14px;line-height:1.7;color:#334155;">${contentHtml}</div>
                <p style="margin:20px 0 0;font-size:14px;color:#334155;">Trân trọng,</p>
                <p style="margin:2px 0 0;font-size:14px;font-weight:700;color:#0F172A;">${escapeHtml(adminName)}</p>
                <p style="margin:2px 0 0;font-size:13px;color:#64748B;">Bộ phận hỗ trợ khách hàng VTicket</p>
            `,
            footerNote: "Nếu cần hỗ trợ thêm, bạn hãy phản hồi lại email này.",
        });

        return this.transporter.sendMail({
            from: `"VTicket Support" <${process.env.EMAIL_USER}>`,
            to,
            replyTo,
            subject: `[VTicket] ${subject}`,
            html: htmlContent,
        });
    }

    /**
     * Send notification email when organizer request is approved
     * @param {string} toEmail 
     * @param {string} organizationName 
     * @param {string} fullName 
     */
    async sendOrganizerApprovedEmail(toEmail, organizationName, fullName = 'Quý khách') {
        const subject = '[VTicket] Yêu cầu đăng ký Ban Tổ Chức đã được phê duyệt';
        const htmlContent = renderEmailLayout({
            title: 'Yêu cầu Ban Tổ Chức đã được phê duyệt',
            preheader: `Đơn vị ${organizationName} đã được cấp quyền Ban Tổ Chức trên VTicket.`,
            contentHtml: `
                <p style="margin:0 0 12px;font-size:14px;color:#334155;">Xin chào <strong>${escapeHtml(fullName)}</strong>,</p>
                <p style="margin:0 0 16px;font-size:14px;line-height:1.7;color:#334155;">
                    Yêu cầu đăng ký trở thành <strong>Ban Tổ Chức</strong> cho đơn vị <strong>${escapeHtml(organizationName)}</strong> đã được Quản trị viên VTicket phê duyệt.
                </p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;background:#ECFDF5;border-left:4px solid #10B981;border-radius:6px;">
                    <tr>
                        <td style="padding:14px 16px;">
                            <p style="margin:0;font-size:14px;font-weight:700;color:#065F46;">Tài khoản của bạn đã được nâng cấp quyền Ban Tổ Chức.</p>
                            <p style="margin:6px 0 0;font-size:13px;line-height:1.6;color:#047857;">Bạn có thể bắt đầu đăng tải sự kiện, quản lý vé và sơ đồ chỗ ngồi ngay bây giờ.</p>
                        </td>
                    </tr>
                </table>
                <p style="margin:0;font-size:14px;line-height:1.7;color:#334155;">Vui lòng đăng nhập lại vào VTicket để sử dụng bảng điều khiển dành cho Ban Tổ Chức.</p>
            `,
        });

        console.log(`[Email Service] Organizer Approval Email sent to ${toEmail}`);

        if (this.transporter) {
            try {
                await this.transporter.sendMail({
                    from: `"VTicket Support" <${process.env.EMAIL_USER}>`,
                    to: toEmail,
                    subject,
                    html: htmlContent,
                });
            } catch (error) {
                console.error('Error sending organizer approval email:', error.message);
            }
        }
    }

    /**
     * Send notification email when organizer request is rejected
     * @param {string} toEmail 
     * @param {string} organizationName 
     * @param {string} fullName 
     * @param {string} rejectReason 
     */
    async sendOrganizerRejectedEmail(toEmail, organizationName, fullName = 'Quý khách', rejectReason = '') {
        const subject = '[VTicket] Thông báo về yêu cầu đăng ký Ban Tổ Chức';
        const htmlContent = renderEmailLayout({
            title: 'Kết quả xét duyệt yêu cầu Ban Tổ Chức',
            preheader: `Yêu cầu đăng ký Ban Tổ Chức cho đơn vị ${organizationName} chưa được phê duyệt.`,
            contentHtml: `
                <p style="margin:0 0 12px;font-size:14px;color:#334155;">Xin chào <strong>${escapeHtml(fullName)}</strong>,</p>
                <p style="margin:0 0 16px;font-size:14px;line-height:1.7;color:#334155;">
                    Cảm ơn bạn đã gửi yêu cầu đăng ký trở thành <strong>Ban Tổ Chức</strong> tại VTicket cho đơn vị <strong>${escapeHtml(organizationName)}</strong>.
                    Sau khi xem xét hồ sơ, yêu cầu của bạn <strong>chưa được phê duyệt</strong> vào thời điểm này.
                </p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;background:#FEF2F2;border-left:4px solid #EF4444;border-radius:6px;">
                    <tr>
                        <td style="padding:14px 16px;">
                            <p style="margin:0;font-size:13px;font-weight:700;color:#991B1B;">Lý do từ chối</p>
                            <p style="margin:6px 0 0;font-size:13px;line-height:1.6;color:#B91C1C;">${escapeHtml(rejectReason || 'Hồ sơ cung cấp chưa đủ thông tin hoặc chưa đáp ứng tiêu chuẩn của VTicket.')}</p>
                        </td>
                    </tr>
                </table>
                <p style="margin:0;font-size:14px;line-height:1.7;color:#334155;">Bạn có thể cập nhật lại hồ sơ và gửi yêu cầu mới trên trang cá nhân của mình.</p>
            `,
        });

        console.log(`[Email Service] Organizer Rejection Email sent to ${toEmail}`);

        if (this.transporter) {
            try {
                await this.transporter.sendMail({
                    from: `"VTicket Support" <${process.env.EMAIL_USER}>`,
                    to: toEmail,
                    subject,
                    html: htmlContent,
                });
            } catch (error) {
                console.error('Error sending organizer rejection email:', error.message);
            }
        }
    }
}

module.exports = new EmailService();
