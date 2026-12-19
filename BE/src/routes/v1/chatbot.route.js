const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const chatbotController = require('../../controllers/v1/chatbot/chatbot.controller');
const { authenticate, optionalAuthenticate } = require('../../middlewares/auth.middleware');

const chatbotLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Bạn đang gửi tin nhắn quá nhanh. Vui lòng thử lại sau ít phút.',
  },
});

const allowGuestOrUser = (req, res, next) => {
  if (req.user && req.user.role !== 'USER') {
    return res.status(403).json({
      success: false,
      message: 'Chatbot chỉ khả dụng cho khách và người dùng',
    });
  }
  return next();
};

router.post('/message', chatbotLimiter, optionalAuthenticate, allowGuestOrUser, chatbotController.sendMessage);
router.post('/support', chatbotLimiter, optionalAuthenticate, allowGuestOrUser, chatbotController.createSupportTicket);
router.get('/sessions', authenticate, allowGuestOrUser, chatbotController.getSessions);
router.get('/sessions/:id', authenticate, allowGuestOrUser, chatbotController.getSessionDetail);

module.exports = router;

