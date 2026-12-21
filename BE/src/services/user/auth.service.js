const prisma = require('../../config/prisma');
const bcrypt = require('bcryptjs');
const JwtUtils = require('../../utils/jwtUtils');
const UserMapper = require('../../mappers/user.mapper');
const otpService = require('../../shared/otp.service');
const emailService = require('../../shared/email.service');
const refreshTokenService = require('../../shared/refreshToken.service');
const { getRedisClient } = require('../../config/redis');

const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCK_SECONDS = 15 * 60;
const loginAttemptMemory = new Map();
const {
    BadRequestException,
    UnauthorizedException,
    ForbiddenException,
    NotFoundException,
    ConflictException,
} = require('../../exceptions');

const { OAuth2Client } = require('google-auth-library');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

class AuthService {
    /**
     * Handle User Registration
     * @param {Object} data - { fullName, email, password, confirmPassword }
     */
    async register({ fullName, email, password, confirmPassword }) {
        // 4 & 4a. Validate input data
        if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
            throw new BadRequestException('Họ và tên không hợp lệ (tối thiểu 2 ký tự)');
        }

        if (!email || typeof email !== 'string') {
            throw new BadRequestException('Vui lòng nhập địa chỉ email');
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const normalizedEmail = email.trim().toLowerCase();
        if (!emailRegex.test(normalizedEmail)) {
            throw new BadRequestException('Địa chỉ email không đúng định dạng');
        }

        if (!password || typeof password !== 'string' || password.length < 6) {
            throw new BadRequestException('Mật khẩu phải có độ dài tối thiểu 6 ký tự');
        }

        if (password !== confirmPassword) {
            throw new BadRequestException('Mật khẩu xác nhận không khớp');
        }

        // 5. Check if email already exists
        const existingUser = await prisma.user.findUnique({
            where: { email: normalizedEmail },
            include: { profile: true },
        });

        const hashedPassword = await bcrypt.hash(password, 10);

        // 5a. If email exists and already verified
        if (existingUser && existingUser.isVerified) {
            throw new ConflictException('Email này đã được sử dụng');
        }

        // 5b. Do not overwrite password/profile of an unverified account (prevents account takeover)
        if (existingUser && !existingUser.isVerified) {
            throw new ConflictException(
                'Email này đã được đăng ký nhưng chưa xác thực. Vui lòng kiểm tra email hoặc sử dụng chức năng Gửi lại mã OTP.'
            );
        }

        // 6. Find or create default USER role
        let userRole = await prisma.role.findUnique({
            where: { roleName: 'USER' },
        });

        if (!userRole) {
            userRole = await prisma.role.create({
                data: { roleName: 'USER' },
            });
        }

        // 6. Create unverified user and profile
        const newUser = await prisma.user.create({
            data: {
                email: normalizedEmail,
                password: hashedPassword,
                roleId: userRole.id,
                status: 'ACTIVE',
                isVerified: false,
                profile: {
                    create: {
                        fullName: fullName.trim(),
                    },
                },
            },
            include: {
                role: true,
                profile: true,
            },
        });

        // 7. Generate and send OTP
        const otp = await otpService.createOtp(normalizedEmail);
        await emailService.sendOtpEmail(normalizedEmail, otp, fullName.trim());

        return {
            email: newUser.email,
            isVerified: false,
            message: 'Đăng ký thành công. Vui lòng kiểm tra email để xác thực tài khoản',
        };
    }

    /**
     * Verify OTP and activate account
     * @param {string} email 
     * @param {string} otp 
     */
    async verifyOtp(email, otp) {
        if (!email || !otp) {
            throw new BadRequestException('Vui lòng cung cấp email và mã OTP');
        }

        const normalizedEmail = email.trim().toLowerCase();

        // 10. Check validity and expiration of OTP
        await otpService.verifyOtp(normalizedEmail, otp);

        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        });

        if (!user) {
            throw new NotFoundException('Không tìm thấy tài khoản người dùng');
        }

        // 11. Activate account
        await prisma.user.update({
            where: { email: normalizedEmail },
            data: {
                isVerified: true,
                status: 'ACTIVE',
            },
        });

        // Thông báo realtime chào mừng người dùng mới (nếu cấu hình cho phép)
        await this._notifyAccountRegistered(user);

        return {
            email: normalizedEmail,
            isVerified: true,
        };
    }

    /**
     * Gửi thông báo realtime cho tài khoản vừa được kích hoạt.
     * Lỗi thông báo không được làm fail luồng xác thực OTP.
     * @private
     */
    async _notifyAccountRegistered(user) {
        try {
            const notificationService = require('../notification/notification.service');

            await notificationService.notify({
                type: 'ACCOUNT_REGISTRATION',
                userId: user.id,
                title: 'Chào mừng bạn đến với VTicket',
                body: 'Tài khoản của bạn đã được kích hoạt thành công. Khám phá các sự kiện hấp dẫn ngay hôm nay.',
                link: '/events',
            });
        } catch (error) {
            console.error('[Notification] Gửi thông báo đăng ký lỗi:', error.code || error.name || error.message);
        }
    }

    /**
     * Resend OTP for unverified user
     * @param {string} email 
     */
    async resendOtp(email) {
        if (!email) {
            throw new BadRequestException('Vui lòng cung cấp địa chỉ email');
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
            include: { profile: true },
        });

        if (!user) {
            throw new NotFoundException('Email chưa được đăng ký trong hệ thống');
        }

        if (user.isVerified) {
            throw new BadRequestException('Tài khoản này đã được kích hoạt. Bạn có thể đăng nhập');
        }

        const otp = await otpService.createOtp(normalizedEmail);
        const fullName = user.profile ? user.profile.fullName : 'Quý khách';
        await emailService.sendOtpEmail(normalizedEmail, otp, fullName);

        return {
            email: normalizedEmail,
            message: 'Mã OTP mới đã được gửi đến email của bạn',
        };
    }

    async _getLoginAttempts(email) {
        const key = `auth:login_fail:${email}`;
        const redis = getRedisClient();
        if (redis) {
            try {
                const count = await redis.get(key);
                return Number(count) || 0;
            } catch {
                // fallback memory
            }
        }
        const entry = loginAttemptMemory.get(key);
        if (!entry || entry.expiresAt <= Date.now()) {
            loginAttemptMemory.delete(key);
            return 0;
        }
        return entry.count;
    }

    async _recordFailedLogin(email) {
        const key = `auth:login_fail:${email}`;
        const redis = getRedisClient();
        if (redis) {
            try {
                const count = await redis.incr(key);
                if (count === 1) {
                    await redis.expire(key, LOGIN_LOCK_SECONDS);
                }
                return count;
            } catch {
                // fallback memory
            }
        }
        const current = await this._getLoginAttempts(email);
        const nextCount = current + 1;
        loginAttemptMemory.set(key, {
            count: nextCount,
            expiresAt: Date.now() + LOGIN_LOCK_SECONDS * 1000,
        });
        return nextCount;
    }

    async _clearFailedLogin(email) {
        const key = `auth:login_fail:${email}`;
        loginAttemptMemory.delete(key);
        const redis = getRedisClient();
        if (redis) {
            try {
                await redis.del(key);
            } catch {
                // ignore
            }
        }
    }

    /**
     * Handle Login business logic
     * @param {string} email
     * @param {string} password
     * @returns {Promise<Object>} Auth DTO
     */
    async login(email, password) {
        if (!email || !password) {
            throw new BadRequestException('Vui lòng nhập đầy đủ email và mật khẩu');
        }

        const normalizedEmail = email.trim().toLowerCase();

        const failedAttempts = await this._getLoginAttempts(normalizedEmail);
        if (failedAttempts >= MAX_LOGIN_ATTEMPTS) {
            throw new ForbiddenException(
                'Bạn đã nhập sai mật khẩu quá 5 lần. Vui lòng thử lại sau 15 phút.'
            );
        }

        // 1. Find user by email including Role and Profile
        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
            include: {
                role: true,
                profile: true,
            },
        });

        if (!user) {
            await this._recordFailedLogin(normalizedEmail);
            throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
        }

        // 2. Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            const count = await this._recordFailedLogin(normalizedEmail);
            if (count >= MAX_LOGIN_ATTEMPTS) {
                throw new ForbiddenException(
                    'Bạn đã nhập sai mật khẩu quá 5 lần. Vui lòng thử lại sau 15 phút.'
                );
            }
            throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
        }

        await this._clearFailedLogin(normalizedEmail);

        // 3. Check account status & verification
        if (user.status === 'BANNED') {
            throw new ForbiddenException('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Admin.');
        }

        if (user.status === 'INACTIVE' || !user.isVerified) {
            throw new ForbiddenException('Tài khoản chưa được kích hoạt. Vui lòng xác thực mã OTP trước khi đăng nhập.');
        }

        // 4. Issue Access Token + Refresh Token
        return this.issueAuthTokens(user);
    }

    /**
     * Issue access token and store refresh token in Redis
     * @param {Object} user
     */
    async issueAuthTokens(user) {
        const tokenPayload = {
            id: user.id,
            email: user.email,
            role: user.role.roleName,
            status: user.status,
        };

        const accessToken = JwtUtils.generateToken(tokenPayload);
        const {
            token: refreshToken,
            jti,
            ttlSeconds,
        } = JwtUtils.generateRefreshToken({ id: user.id });

        await refreshTokenService.store(user.id, jti, ttlSeconds);

        return {
            authResponse: UserMapper.toAuthResponse(user, accessToken),
            refreshToken,
            refreshTtlSeconds: ttlSeconds,
        };
    }

    /**
     * Rotate refresh token and issue a new access token
     * @param {string} refreshToken
     */
    async refreshToken(refreshToken) {
        if (!refreshToken) {
            throw new UnauthorizedException('Không tìm thấy refresh token');
        }

        let decoded;
        try {
            decoded = JwtUtils.verifyRefreshToken(refreshToken);
        } catch {
            throw new UnauthorizedException('Phiên đăng nhập không hợp lệ hoặc đã hết hạn');
        }

        const isStored = await refreshTokenService.exists(decoded.id, decoded.jti);
        if (!isStored) {
            throw new UnauthorizedException('Phiên đăng nhập đã hết hạn hoặc đã bị thu hồi');
        }

        const user = await prisma.user.findUnique({
            where: { id: decoded.id },
            include: {
                role: true,
                profile: true,
            },
        });

        if (!user || user.status !== 'ACTIVE' || !user.isVerified) {
            await refreshTokenService.revoke(decoded.id, decoded.jti);
            throw new UnauthorizedException('Tài khoản không khả dụng hoặc đã bị khóa');
        }

        // Token rotation: revoke old refresh token and issue a new pair
        await refreshTokenService.revoke(decoded.id, decoded.jti);
        return this.issueAuthTokens(user);
    }

    /**
     * Revoke refresh token on logout
     * @param {string|null} refreshToken
     */
    async logout(refreshToken) {
        if (!refreshToken) return;

        try {
            const decoded = JwtUtils.verifyRefreshToken(refreshToken);
            if (decoded?.id && decoded?.jti) {
                await refreshTokenService.revoke(decoded.id, decoded.jti);
            }
        } catch {
            // Ignore invalid/expired token during logout
        }
    }

    /**
     * Get current authenticated user profile
     * @param {string} userId
     * @returns {Promise<Object>} User Profile DTO
     */
    async getProfile(userId) {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                role: true,
                profile: true,
            },
        });

        if (!user) {
            throw new NotFoundException('Không tìm thấy người dùng');
        }

        return UserMapper.toUserProfileResponse(user);
    }


    async forgotPassword(email) {
        if (!email || typeof email !== 'string') {
            throw new BadRequestException('Vui lòng cung cấp địa chỉ email');
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Kiểm tra email có tồn tại trong database
        const user = await prisma.user.findUnique({
            where: {
                email: normalizedEmail,
            },
            include: {
                profile: true,
            },
        });

        // Không tìm thấy email
        if (!user) {
            throw new NotFoundException(
                'Email chưa được đăng ký trong hệ thống'
            );
        }

        // Tạo OTP
        const otp = await otpService.createOtp(normalizedEmail);

        // Lấy tên người dùng
        const fullName = user.profile
            ? user.profile.fullName
            : 'Quý khách';

        // Gửi OTP qua email đặt lại mật khẩu riêng biệt
        await emailService.sendForgotPasswordEmail(
            normalizedEmail,
            otp,
            fullName
        );

        return {
            email: normalizedEmail,
            message: 'Mã OTP đã được gửi đến email của bạn',
        };
    }

    async verifyForgotPasswordOtp(email, otp) {
        if (!email || typeof email !== 'string') {
            throw new BadRequestException('Vui lòng cung cấp địa chỉ email');
        }
        if (!otp || typeof otp !== 'string') {
            throw new BadRequestException('Vui lòng cung cấp mã OTP');
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        });

        if (!user) {
            throw new NotFoundException('Tài khoản không tồn tại trong hệ thống');
        }

        await otpService.verifyOtp(normalizedEmail, otp.trim());

        const resetToken = JwtUtils.generateResetPasswordToken({
            id: user.id,
            email: normalizedEmail,
            purpose: 'reset-password',
        });

        return {
            email: normalizedEmail,
            resetToken,
        };
    }

    /**
     * Handle Reset Password with resetToken or OTP
     * @param {Object} param - { resetToken, email, otp, password, confirmPassword }
     */
    async resetPassword({ resetToken, email, otp, password, confirmPassword }) {
        if (!password || typeof password !== 'string' || password.length < 8) {
            throw new BadRequestException('Mật khẩu mới phải có tối thiểu 8 ký tự');
        }

        if (password !== confirmPassword) {
            throw new BadRequestException('Mật khẩu và xác nhận mật khẩu không khớp');
        }

        let normalizedEmail;

        if (resetToken) {
            let decoded;
            try {
                decoded = JwtUtils.verifyResetPasswordToken(resetToken);
            } catch {
                throw new UnauthorizedException('Phiên đặt lại mật khẩu đã hết hạn hoặc không hợp lệ. Vui lòng thực hiện lại');
            }

            if (decoded?.purpose !== 'reset-password' || !decoded?.email) {
                throw new UnauthorizedException('Token đặt lại mật khẩu không hợp lệ');
            }
            normalizedEmail = decoded.email;
        } else {
            if (!email || typeof email !== 'string') {
                throw new BadRequestException('Vui lòng cung cấp địa chỉ email');
            }

            if (!otp || typeof otp !== 'string') {
                throw new BadRequestException('Vui lòng cung cấp mã OTP');
            }

            normalizedEmail = email.trim().toLowerCase();
        }

        // 1. Kiểm tra tài khoản tồn tại
        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        });

        if (!user) {
            throw new NotFoundException('Tài khoản không tồn tại trong hệ thống');
        }

        // 2. Xác thực OTP nếu không dùng resetToken
        if (!resetToken) {
            await otpService.verifyOtp(normalizedEmail, otp.trim());
        }

        // 3. Hash mật khẩu mới và cập nhật
        const hashedPassword = await bcrypt.hash(password, 10);

        await prisma.user.update({
            where: { email: normalizedEmail },
            data: {
                password: hashedPassword,
                isVerified: true,
            },
        });

        await refreshTokenService.revokeAllForUser(user.id);

        return {
            email: normalizedEmail,
            message: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới',
        };
    }

    async googleLogin(credential) {
        if (!credential) {
            throw new BadRequestException(
                "Không nhận được thông tin xác thực từ Google"
            );
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();

        if (!payload || !payload.email || !payload.email_verified) {
            throw new UnauthorizedException(
                "Tài khoản Google chưa xác thực email"
            );
        }

        const email = payload.email.trim().toLowerCase();
        const fullName = payload.name || email.split("@")[0];

        let user = await prisma.user.findUnique({
            where: { email },
            include: {
                role: true,
                profile: true,
            },
        });

        if (user) {
            if (user.status === "BANNED") {
                throw new ForbiddenException(
                    "Tài khoản của bạn đã bị khóa"
                );
            }

            if (user.status === "INACTIVE") {
                throw new ForbiddenException(
                    "Tài khoản hiện không hoạt động"
                );
            }

            // Nếu email đã tồn tại nhưng chưa xác thực,
            // chỉ xác thực khi Google xác nhận email hợp lệ.
            if (!user.isVerified) {
                user = await prisma.user.update({
                    where: { id: user.id },
                    data: { isVerified: true },
                    include: {
                        role: true,
                        profile: true,
                    },
                });
            }
        } else {
            let userRole = await prisma.role.findUnique({
                where: { roleName: "USER" },
            });

            if (!userRole) {
                userRole = await prisma.role.create({
                    data: { roleName: "USER" },
                });
            }

            user = await prisma.user.create({
                data: {
                    email,
                    // Tài khoản Google không đăng nhập bằng mật khẩu thường.
                    // Giá trị ngẫu nhiên được hash để phù hợp schema hiện tại.
                    password: await bcrypt.hash(
                        require("crypto").randomBytes(32).toString("hex"),
                        10
                    ),
                    roleId: userRole.id,
                    status: "ACTIVE",
                    isVerified: true,
                    profile: {
                        create: {
                            fullName,
                        },
                    },
                },
                include: {
                    role: true,
                    profile: true,
                },
            });
        }

        return this.issueAuthTokens(user);
    }
}

module.exports = new AuthService();
