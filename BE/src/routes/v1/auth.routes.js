 const express = require('express');
const router = express.Router();
const authController = require('../../controllers/v1/user/auth.controller');
const { authLimiter, registerLimiter, otpLimiter } = require('../../middlewares/rate-limit.middleware');

// Public auth routes
router.post('/register', registerLimiter, authController.register);
router.post('/verify-otp', authLimiter, authController.verifyOtp);
router.post('/resend-otp', otpLimiter, authController.resendOtp);
router.post('/login', authLimiter, authController.login);

router.post('/forgot-password', otpLimiter, authController.forgotPassword);
router.post('/forgot-password/verify-otp', authLimiter, authController.verifyForgotPasswordOtp);
router.post('/reset-password', authLimiter, authController.resetPassword);
router.post('/google-login', authLimiter, authController.googleLogin);
router.post('/refresh-token', authController.refreshToken);
router.post('/logout', authController.logout);

module.exports = router;
