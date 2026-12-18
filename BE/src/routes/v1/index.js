const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const adminRoutes = require('./admin.route');
const userRoutes = require('./user.routes');
const uploadRoutes = require('./upload.routes');
const organizerRoutes = require('./organizer.route');
const eventRoutes = require('./event.route');
const categoryRoutes = require('./category.route');
const forumRoutes = require('./forum.route');
const orderRoutes = require('./order.route');
const paymentRoutes = require('./payment.route');
const chatbotRoutes = require('./chatbot.route');
const settingRoutes = require('./setting.route');
const resaleRoutes = require('./resale.route');
const notificationRoutes = require('./notification.route');
const walletRoutes = require('./wallet.route');
const bankRoutes = require('./bank.route');

router.use('/settings', settingRoutes);
router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/users', userRoutes);
router.use('/upload', uploadRoutes);
router.use('/organizer', organizerRoutes);
router.use('/events', eventRoutes);
router.use('/categories', categoryRoutes);
router.use('/forum', forumRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/chatbot', chatbotRoutes);
router.use('/resales', resaleRoutes);
router.use('/notifications', notificationRoutes);
router.use('/wallet', walletRoutes);
router.use('/banks', bankRoutes);

// router.use('/event', eventRoutes);
// router.use('/category', categoryRoutes);

module.exports = router;

