const { GoogleGenAI } = require('@google/genai');
const prisma = require('../../config/prisma');
const { BadRequestException, NotFoundException } = require('../../exceptions');
const {
  getToolDeclarations,
  executeTool,
  sendSupportNotificationEmail,
  resolveSupportRecipient,
  SUPPORT_EMAIL,
  SUPPORT_HOTLINE,
} = require('./chatbot.tools');
const { getSystemInstruction } = require('./chatbot.prompt');

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.6-flash'];

async function generateWithFallback(ai, { contents, config }) {
  const modelsToTry = [GEMINI_MODEL, ...FALLBACK_MODELS.filter((m) => m !== GEMINI_MODEL)];
  let lastError;
  for (const model of modelsToTry) {
    const start = Date.now();
    try {
      const res = await ai.models.generateContent({ model, contents, config });
      console.log(`[Chatbot] ${model} responded in ${Date.now() - start}ms`);
      return res;
    } catch (err) {
      console.warn(`[Chatbot] ${model} failed in ${Date.now() - start}ms:`, err?.status || err?.message);
      lastError = err;
      const msg = String(err?.message || '');
      const isTransient = err?.status === 503 || err?.status === 429 || msg.includes('503') || msg.includes('UNAVAILABLE');
      if (!isTransient) throw err;
    }
  }
  throw lastError;
}

class ChatbotService {
  getClient() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new BadRequestException(
        'Hệ thống Chatbot chưa được cấu hình GEMINI_API_KEY. Vui lòng liên hệ quản trị viên.'
      );
    }
    return new GoogleGenAI({ apiKey });
  }

  async sendMessage({ message, sessionId, history = [], user = null }) {
    if (!message || !message.trim()) {
      throw new BadRequestException('Nội dung tin nhắn không được để trống');
    }

    const ai = this.getClient();
    let activeSessionId = sessionId || null;
    let conversationHistory = [];

    if (user?.id) {
      if (activeSessionId) {
        const existingSession = await prisma.chatSession.findFirst({
          where: { id: activeSessionId, userId: user.id },
          include: {
            messages: {
              orderBy: { createdAt: 'asc' },
              take: 6,
            },
          },
        });
        if (!existingSession) {
          throw new NotFoundException('Không tìm thấy phiên trò chuyện');
        }
        conversationHistory = existingSession.messages.map((m) => ({
          role: m.role === 'model' ? 'model' : 'user',
          parts: [{ text: m.content }],
        }));
      } else {
        const newSession = await prisma.chatSession.create({
          data: {
            userId: user.id,
            title: message.trim().slice(0, 50),
          },
        });
        activeSessionId = newSession.id;
      }
    } else if (Array.isArray(history) && history.length > 0) {
      conversationHistory = history.slice(-6).map((m) => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: String(m.content || '') }],
      }));
    }

    const contents = [
      ...conversationHistory,
      { role: 'user', parts: [{ text: message.trim() }] },
    ];

    const tools = [{ functionDeclarations: getToolDeclarations(Boolean(user?.id)) }];
    let suggestedEvents = [];
    let supportTicketId = null;
    let replyText = '';

    // Multi-turn function calling loop (max 5 rounds)
    for (let round = 0; round < 5; round++) {
      const response = await generateWithFallback(ai, {
        contents,
        config: {
          systemInstruction: getSystemInstruction(user, {
            supportEmail: SUPPORT_EMAIL,
            supportHotline: SUPPORT_HOTLINE,
          }),
          tools,
        },
      });

      const functionCalls = response.functionCalls;
      if (functionCalls && functionCalls.length > 0) {
        const modelParts = response.candidates?.[0]?.content?.parts || [];
        contents.push({ role: 'model', parts: modelParts });

        const functionResponseParts = [];
        for (const call of functionCalls) {
          const result = await executeTool(call.name, call.args || {}, user);
          if (call.name === 'searchEvents' && Array.isArray(result.events)) {
            suggestedEvents = result.events;
          }
          if (call.name === 'createSupportTicket' && result.ticketId) {
            supportTicketId = result.ticketId;
          }
          functionResponseParts.push({
            functionResponse: {
              name: call.name,
              response: result,
            },
          });
        }
        contents.push({ role: 'user', parts: functionResponseParts });
        continue;
      }

      replyText = response.text || 'Xin lỗi, mình chưa thể xử lý yêu cầu này. Bạn thử lại nhé!';
      break;
    }

    if (!replyText) {
      replyText = 'Xin lỗi, mình chưa thể hoàn tất yêu cầu. Bạn có thể liên hệ CSKH để được hỗ trợ trực tiếp.';
    }

    if (user?.id && activeSessionId) {
      await prisma.chatMessage.createMany({
        data: [
          {
            sessionId: activeSessionId,
            role: 'user',
            content: message.trim(),
          },
          {
            sessionId: activeSessionId,
            role: 'model',
            content: replyText,
            metadata:
              suggestedEvents.length > 0 || supportTicketId
                ? { suggestedEvents, supportTicketId }
                : undefined,
          },
        ],
      });
      await prisma.chatSession.update({
        where: { id: activeSessionId },
        data: { updatedAt: new Date() },
      });
    }

    return {
      sessionId: activeSessionId,
      reply: replyText,
      suggestedEvents,
      supportTicketId,
      supportInfo: {
        email: SUPPORT_EMAIL,
        hotline: SUPPORT_HOTLINE,
      },
    };
  }

  async getSessions(userId) {
    return prisma.chatSession.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      take: 20,
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async getSessionDetail(sessionId, userId) {
    const session = await prisma.chatSession.findFirst({
      where: { id: sessionId, userId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!session) {
      throw new NotFoundException('Không tìm thấy phiên trò chuyện');
    }
    return session;
  }

  async createSupportTicket({ name, email, subject, message, userId = null, eventId = null }) {
    if (!name || !email || !subject || !message) {
      throw new BadRequestException('Vui lòng điền đầy đủ họ tên, email, tiêu đề và nội dung');
    }
    const { organizerId, recipientEmail, eventName } = await resolveSupportRecipient(eventId);
    const ticket = await prisma.supportTicket.create({
      data: {
        userId,
        eventId: eventId || null,
        organizerId,
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
        // Phải lưu null tường minh: Prisma+Mongo bỏ qua field null khi tạo,
        // khiến bộ lọc deletedAt/readAt = null không khớp ticket mới.
        readAt: null,
        deletedAt: null,
      },
    });
    await sendSupportNotificationEmail(ticket, recipientEmail, eventName);
    return {
      ticket,
      routedTo: eventId && organizerId ? 'ORGANIZER' : 'ADMIN',
      supportInfo: {
        email: recipientEmail,
        hotline: SUPPORT_HOTLINE,
      },
    };
  }
}

module.exports = new ChatbotService();

