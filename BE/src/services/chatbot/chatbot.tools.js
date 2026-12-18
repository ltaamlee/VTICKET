const prisma = require('../../config/prisma');
const emailService = require('../../shared/email.service');

const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'hinatasann832024@gmail.com';
const SUPPORT_HOTLINE = process.env.SUPPORT_HOTLINE || '1900 1234';

/**
 * Send notification email to CSKH/Admin when a support ticket is created.
 * Fail-safe: logs warning if SMTP is not configured so ticket creation still succeeds.
 */
async function sendSupportNotificationEmail(ticket, recipientEmail = SUPPORT_EMAIL, eventName = null) {
  if (!emailService.transporter) {
    console.warn('[Chatbot] EmailService transporter not configured; skipping support notification email.');
    return false;
  }

  try {
    const targetEmail = recipientEmail || SUPPORT_EMAIL;
    const eventRow = eventName ? `<p><strong>Sự kiện:</strong> ${eventName}</p>` : '';
    await emailService.transporter.sendMail({
      from: `"VTicket CSKH" <${process.env.EMAIL_USER}>`,
      to: targetEmail,
      replyTo: ticket.email,
      subject: `[VTICKET CSKH] ${eventName ? `[${eventName}] ` : ''}${ticket.subject}`,
      html: `
        <h3>Phiếu hỗ trợ khách hàng mới (#${ticket.id})</h3>
        ${eventRow}
        <p><strong>Người gửi:</strong> ${ticket.name} (${ticket.email})</p>
        <p><strong>Chủ đề:</strong> ${ticket.subject}</p>
        <p><strong>Nội dung:</strong></p>
        <p>${ticket.message.replace(/\n/g, '<br/>')}</p>
      `,
    });
    return true;
  } catch (err) {
    console.error('[Chatbot] Failed to send support notification email:', err.message);
    return false;
  }
}

async function resolveSupportRecipient(eventId) {
  if (!eventId) {
    return { organizerId: null, recipientEmail: SUPPORT_EMAIL, eventName: null };
  }

  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: {
      id: true,
      name: true,
      organizerId: true,
      organizer: {
        select: {
          email: true,
          organizerProfile: {
            select: { contactEmail: true },
          },
        },
      },
    },
  });

  if (!event) {
    return { organizerId: null, recipientEmail: SUPPORT_EMAIL, eventName: null };
  }

  const organizerEmail =
    event.organizer?.organizerProfile?.contactEmail || event.organizer?.email || SUPPORT_EMAIL;

  return {
    organizerId: event.organizerId || null,
    recipientEmail: organizerEmail,
    eventName: event.name,
  };
}

const publicToolDeclarations = [
  {
    name: 'searchEvents',
    description:
      'Tìm kiếm các sự kiện đang mở bán trên VTICKET theo từ khóa, danh mục hoặc thời gian.',
    parameters: {
      type: 'OBJECT',
      properties: {
        keyword: {
          type: 'STRING',
          description: 'Từ khóa tìm kiếm tên sự kiện, địa điểm hoặc mô tả',
        },
        categoryName: {
          type: 'STRING',
          description: 'Tên danh mục sự kiện (ví dụ: Âm nhạc, Workshop, Thể thao)',
        },
        limit: {
          type: 'INTEGER',
          description: 'Số lượng sự kiện tối đa trả về (mặc định 5, tối đa 10)',
        },
      },
    },
  },
  {
    name: 'getEventDetail',
    description:
      'Lấy thông tin chi tiết của một sự kiện cụ thể bao gồm mô tả, địa điểm, suất diễn và loại vé.',
    parameters: {
      type: 'OBJECT',
      properties: {
        eventId: {
          type: 'STRING',
          description: 'ID của sự kiện (ObjectId)',
        },
      },
      required: ['eventId'],
    },
  },
  {
    name: 'createSupportTicket',
    description:
      'Tạo phiếu hỗ trợ gửi tới Ban Tổ Chức (nếu có eventId của sự kiện cần hỗ trợ) hoặc bộ phận CSKH hệ thống.',
    parameters: {
      type: 'OBJECT',
      properties: {
        name: { type: 'STRING', description: 'Tên người liên hệ' },
        email: { type: 'STRING', description: 'Email người liên hệ' },
        subject: { type: 'STRING', description: 'Tiêu đề vấn đề cần hỗ trợ' },
        message: { type: 'STRING', description: 'Nội dung chi tiết vấn đề' },
        eventId: { type: 'STRING', description: 'ID sự kiện cần hỗ trợ (nếu liên quan tới sự kiện cụ thể để gửi tới BTC)' },
      },
      required: ['name', 'email', 'subject', 'message'],
    },
  },
];

const authToolDeclarations = [
  {
    name: 'getMyOrders',
    description:
      'Tra cứu danh sách đơn hàng đặt vé của người dùng hiện tại đang đăng nhập.',
    parameters: {
      type: 'OBJECT',
      properties: {
        status: {
          type: 'STRING',
          description: 'Lọc theo trạng thái đơn hàng (ví dụ: PENDING, PAID, CANCELLED)',
        },
      },
    },
  },
  {
    name: 'getMyTickets',
    description:
      'Tra cứu danh sách vé đã mua và trạng thái check-in của người dùng hiện tại đang đăng nhập.',
    parameters: {
      type: 'OBJECT',
      properties: {},
    },
  },
];

function getToolDeclarations(isAuthenticated) {
  return isAuthenticated
    ? [...publicToolDeclarations, ...authToolDeclarations]
    : publicToolDeclarations;
}

async function executeTool(name, args = {}, user = null) {
  switch (name) {
    case 'searchEvents': {
      const limit = Math.min(Math.max(Number(args.limit) || 5, 1), 10);
      const now = new Date();
      const where = {
        status: 'APPROVED',
        endAt: { gte: now },
        sessions: {
          some: {
            startAt: { gte: now },
          },
        },
      };

      if (args.keyword) {
        where.OR = [
          { name: { contains: args.keyword, mode: 'insensitive' } },
          { location: { contains: args.keyword, mode: 'insensitive' } },
        ];
      }

      if (args.categoryName) {
        where.category = {
          name: { contains: args.categoryName, mode: 'insensitive' },
        };
      }

      const events = await prisma.event.findMany({
        where,
        take: Math.max(limit * 2, 10),
        orderBy: { startAt: 'asc' },
        select: {
          id: true,
          name: true,
          slug: true,
          bannerUrl: true,
          thumbnailUrl: true,
          location: true,
          eventType: true,
          startAt: true,
          category: { select: { name: true } },
          sessions: {
            where: { startAt: { gte: now } },
            take: 1,
            orderBy: { startAt: 'asc' },
            select: { startAt: true, endAt: true },
          },
          ticketTypes: {
            select: { price: true },
            orderBy: { price: 'asc' },
            take: 1,
          },
          _count: {
            select: { tickets: true },
          },
        },
      });

      // Ưu tiên sự kiện sắp diễn ra gần nhất, sau đó xếp theo độ hot (số vé đã bán)
      const ranked = events
        .sort((a, b) => {
          const soldDiff = (b._count?.tickets || 0) - (a._count?.tickets || 0);
          if (soldDiff !== 0) return soldDiff;
          return new Date(a.startAt || 0) - new Date(b.startAt || 0);
        })
        .slice(0, limit);

      return {
        events: ranked.map((ev) => ({
          id: ev.id,
          title: ev.name,
          slug: ev.slug,
          banner: ev.bannerUrl || ev.thumbnailUrl || null,
          location: ev.location,
          eventType: ev.eventType,
          category: ev.category?.name || null,
          startTime: ev.sessions?.[0]?.startAt || ev.startAt || null,
          minPrice: ev.ticketTypes?.[0]?.price ?? null,
        })),
      };
    }

    case 'getEventDetail': {
      if (!args.eventId) {
        return { error: 'Thiếu eventId' };
      }
      const event = await prisma.event.findUnique({
        where: { id: args.eventId },
        select: {
          id: true,
          name: true,
          slug: true,
          location: true,
          eventType: true,
          status: true,
          category: { select: { name: true } },
          sessions: {
            orderBy: { startAt: 'asc' },
            select: { id: true, startAt: true, endAt: true },
          },
          ticketTypes: {
            select: { id: true, name: true, price: true, capacity: true, soldQuantity: true, status: true },
          },
        },
      });
      if (!event) return { error: 'Không tìm thấy sự kiện' };
      return { event };
    }

    case 'getMyOrders': {
      if (!user?.id) {
        return { error: 'Người dùng chưa đăng nhập. Vui lòng đăng nhập để tra cứu đơn hàng.' };
      }
      const where = { userId: user.id };
      if (args.status) where.status = args.status;

      const orders = await prisma.order.findMany({
        where,
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          orderCode: true,
          totalAmount: true,
          status: true,
          createdAt: true,
          orderItems: {
            select: {
              quantity: true,
              unitPrice: true,
            },
          },
        },
      });
      return {
        orders,
        count: orders.length,
        note: orders.length === 0 ? 'Người dùng hiện chưa có đơn hàng nào.' : undefined,
      };
    }

    case 'getMyTickets': {
      if (!user?.id) {
        return { error: 'Người dùng chưa đăng nhập. Vui lòng đăng nhập để tra cứu vé.' };
      }
      const tickets = await prisma.ticket.findMany({
        where: { userId: user.id },
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          ticketCode: true,
          status: true,
          checkInAt: true,
          event: { select: { id: true, name: true } },
          ticketType: { select: { name: true, price: true } },
        },
      });
      return { tickets };
    }

    case 'createSupportTicket': {
      const { name: senderName, email, subject, message, eventId } = args;
      if (!senderName || !email || !subject || !message) {
        return { error: 'Vui lòng cung cấp đầy đủ tên, email, tiêu đề và nội dung.' };
      }
      const { organizerId, recipientEmail, eventName } = await resolveSupportRecipient(eventId);
      const ticket = await prisma.supportTicket.create({
        data: {
          userId: user?.id || null,
          eventId: eventId || null,
          organizerId,
          name: senderName,
          email,
          subject,
          message,
          // Phải lưu null tường minh: Prisma+Mongo bỏ qua field null khi tạo,
          // khiến bộ lọc deletedAt/readAt = null không khớp ticket mới.
          readAt: null,
          deletedAt: null,
        },
      });
      await sendSupportNotificationEmail(ticket, recipientEmail, eventName);
      return {
        success: true,
        ticketId: ticket.id,
        routedTo: eventId && organizerId ? 'ORGANIZER' : 'ADMIN',
        supportEmail: recipientEmail,
        supportHotline: SUPPORT_HOTLINE,
      };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

module.exports = {
  getToolDeclarations,
  executeTool,
  sendSupportNotificationEmail,
  resolveSupportRecipient,
  SUPPORT_EMAIL,
  SUPPORT_HOTLINE,
};

