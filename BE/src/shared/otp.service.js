const { MongoClient } = require('mongodb');
const crypto = require('node:crypto');
const { BadRequestException } = require('../exceptions');
const dns = require('node:dns');

dns.setServers(['8.8.8.8']);

const MAX_OTP_ATTEMPTS = 5;

class OtpService {
    constructor() {
        this.client = null;
        this.db = null;
        this.memoryStore = new Map();
        this.initMongo();
    }

    async initMongo() {
        try {
            const uri = process.env.DATABASE_URL;
            if (uri) {
                this.client = new MongoClient(uri);
                await this.client.connect();
                this.db = this.client.db();
                await this.db.collection('otps').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
            }
        } catch (err) {
            console.warn('MongoDB connection for OtpService failed, using in-memory store:', err.message);
        }
    }

    /**
     * Generate 6-digit random OTP
     */
    generateOtpCode() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }

    /**
     * Hash OTP bằng HMAC-SHA256 để không lưu plaintext trong DB
     */
    hashOtp(email, otp) {
        const secret =
            process.env.OTP_SECRET ||
            process.env.JWT_SECRET ||
            'vticket-otp-secret';
        return crypto
            .createHmac('sha256', secret)
            .update(`${email}:${otp}`)
            .digest('hex');
    }

    /**
     * So sánh hash OTP an toàn theo thời gian hằng
     */
    verifyOtpHash(email, inputOtp, storedHash) {
        if (!storedHash || typeof storedHash !== 'string') return false;
        const computed = this.hashOtp(email, inputOtp);
        const a = Buffer.from(computed, 'hex');
        const b = Buffer.from(storedHash, 'hex');
        if (a.length !== b.length) return false;
        return crypto.timingSafeEqual(a, b);
    }

    /**
     * Create and store OTP for an email
     * @param {string} email 
     * @returns {Promise<string>} 6-digit OTP code
     */
    async createOtp(email) {
        const normalizedEmail = email.trim().toLowerCase();
        const otp = this.generateOtpCode();
        const otpHash = this.hashOtp(normalizedEmail, otp);
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes validity

        // Store in memory fallback
        this.memoryStore.set(normalizedEmail, {
            otpHash,
            attempts: 0,
            expiresAt,
        });

        // Store in MongoDB otps collection
        if (this.db) {
            try {
                await this.db.collection('otps').updateOne(
                    { email: normalizedEmail },
                    {
                        $set: {
                            otpHash,
                            attempts: 0,
                            expiresAt,
                            createdAt: new Date(),
                        },
                        $unset: { otp: '' },
                    },
                    { upsert: true }
                );
            } catch (err) {
                console.warn('Failed saving OTP to MongoDB, using memory store:', err.message);
            }
        }

        return otp;
    }

    /**
     * Verify provided OTP for an email
     * @param {string} email 
     * @param {string} inputOtp 
     */
    async verifyOtp(email, inputOtp) {
        if (!email || !inputOtp) {
            throw new BadRequestException('Vui lòng cung cấp email và mã OTP');
        }

        const normalizedEmail = email.trim().toLowerCase();
        let otpRecord = null;

        if (this.db) {
            try {
                otpRecord = await this.db.collection('otps').findOne({ email: normalizedEmail });
            } catch (err) {
                console.warn('Querying MongoDB for OTP failed, checking memory store:', err.message);
            }
        }

        if (!otpRecord) {
            otpRecord = this.memoryStore.get(normalizedEmail);
        }

        if (!otpRecord) {
            throw new BadRequestException('Mã OTP không hợp lệ hoặc đã hết hạn');
        }

        const now = new Date();
        if (new Date(otpRecord.expiresAt) < now) {
            this.memoryStore.delete(normalizedEmail);
            if (this.db) {
                await this.db.collection('otps').deleteOne({ email: normalizedEmail }).catch(() => { });
            }
            throw new BadRequestException('Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới');
        }

        if (!this.verifyOtpHash(normalizedEmail, inputOtp.trim(), otpRecord.otpHash)) {
            const nextAttempts = (otpRecord.attempts || 0) + 1;

            if (nextAttempts >= MAX_OTP_ATTEMPTS) {
                this.memoryStore.delete(normalizedEmail);
                if (this.db) {
                    await this.db.collection('otps').deleteOne({ email: normalizedEmail }).catch(() => { });
                }
                throw new BadRequestException(
                    `Bạn đã nhập sai mã OTP quá ${MAX_OTP_ATTEMPTS} lần. Vui lòng yêu cầu mã mới`
                );
            }

            if (this.memoryStore.has(normalizedEmail)) {
                this.memoryStore.set(normalizedEmail, {
                    ...otpRecord,
                    attempts: nextAttempts,
                });
            }
            if (this.db) {
                await this.db
                    .collection('otps')
                    .updateOne(
                        { email: normalizedEmail },
                        { $set: { attempts: nextAttempts } }
                    )
                    .catch(() => { });
            }

            throw new BadRequestException(
                `Mã OTP không chính xác (còn ${MAX_OTP_ATTEMPTS - nextAttempts} lần thử)`
            );
        }

        this.memoryStore.delete(normalizedEmail);
        if (this.db) {
            await this.db.collection('otps').deleteOne({ email: normalizedEmail }).catch(() => { });
        }

        return true;
    }
}

module.exports = new OtpService();