const asyncHandler = require('../../../utils/asyncHandler');
const sendResponse = require('../../../utils/sendResponse');
const chatbotService = require('../../../services/chatbot/chatbot.service');

exports.sendMessage = asyncHandler(async (req, res) => {
  const { message, sessionId, history } = req.body;
  const result = await chatbotService.sendMessage({
    message,
    sessionId,
    history,
    user: req.user || null,
  });
  return sendResponse(res, 200, 'Phản hồi chatbot thành công', result);
});

exports.getSessions = asyncHandler(async (req, res) => {
  const sessions = await chatbotService.getSessions(req.user.id);
  return sendResponse(res, 200, 'Lấy danh sách phiên trò chuyện thành công', sessions);
});

exports.getSessionDetail = asyncHandler(async (req, res) => {
  const session = await chatbotService.getSessionDetail(req.params.id, req.user.id);
  return sendResponse(res, 200, 'Lấy chi tiết phiên trò chuyện thành công', session);
});

exports.createSupportTicket = asyncHandler(async (req, res) => {
  const { name, email, subject, message, eventId } = req.body;
  const result = await chatbotService.createSupportTicket({
    name,
    email,
    subject,
    message,
    eventId: eventId || null,
    userId: req.user?.id || null,
  });
  return sendResponse(res, 201, 'Gửi yêu cầu hỗ trợ thành công', result);
});

