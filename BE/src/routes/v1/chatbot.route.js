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

router.post('/message', chatbotLimiter, optionalAuthenticate, chatbotController.sendMessage);
router.post('/support', chatbotLimiter, optionalAuthenticate, chatbotController.createSupportTicket);
router.get('/sessions', authenticate, chatbotController.getSessions);
router.get('/sessions/:id', authenticate, chatbotController.getSessionDetail);

module.exports = router;

