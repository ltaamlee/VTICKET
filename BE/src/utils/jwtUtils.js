const jwt = require('jsonwebtoken');
const crypto = require('node:crypto');

function getSecret() {
    return process.env.JWT_SECRET || 'vticket_super_secret_jwt_key_2026';
}

function getRefreshSecret() {
    return (
        process.env.JWT_REFRESH_SECRET ||
        crypto.createHmac('sha256', getSecret()).update('refresh-token-v1').digest('hex')
    );
}

function getBookingSecret() {
    return crypto.createHmac('sha256', getSecret()).update('booking-session-v1').digest();
}

function getResetPasswordSecret() {
    return crypto.createHmac('sha256', getSecret()).update('reset-password-v1').digest();
}

function parseDurationToSeconds(duration, fallbackSeconds) {
    if (typeof duration === 'number' && Number.isFinite(duration)) {
        return duration;
    }
    if (typeof duration !== 'string') {
        return fallbackSeconds;
    }
    const match = duration.trim().match(/^(\d+)([smhd])$/i);
    if (!match) {
        return fallbackSeconds;
    }
    const value = Number(match[1]);
    const unit = match[2].toLowerCase();
    const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
    return value * multipliers[unit];
}

class JwtUtils {
    /**
     * Generate Access JWT Token
     * @param {Object} payload
     * @returns {string} token
     */
    static generateToken(payload) {
        const secret = getSecret();
        const expiresIn = process.env.JWT_EXPIRES_IN || '3h';
        return jwt.sign(payload, secret, { expiresIn });
    }

    /**
     * Verify Access JWT Token
     * @param {string} token
     * @returns {Object} decoded payload
     */
    static verifyToken(token) {
        const secret = getSecret();
        return jwt.verify(token, secret);
    }

    /**
     * Generate Refresh JWT Token with unique jti for Redis revocation/rotation
     * @param {Object} payload
     * @returns {{ token: string, jti: string, ttlSeconds: number }}
     */
    static generateRefreshToken(payload) {
        const secret = getRefreshSecret();
        const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
        const jti = payload.jti || crypto.randomUUID();
        const ttlSeconds = parseDurationToSeconds(expiresIn, 7 * 86400);
        const token = jwt.sign({ ...payload, jti }, secret, { expiresIn });
        return { token, jti, ttlSeconds };
    }

    /**
     * Verify Refresh JWT Token
     * @param {string} token
     * @returns {Object} decoded payload
     */
    static verifyRefreshToken(token) {
        const secret = getRefreshSecret();
        return jwt.verify(token, secret);
    }

    static generateBookingToken(payload, expiresAt) {
        return jwt.sign({ ...payload, exp: Math.floor(expiresAt.getTime() / 1000) }, getBookingSecret(), { algorithm: 'HS256' });
    }

    static verifyBookingToken(token) {
        return jwt.verify(token, getBookingSecret(), { algorithms: ['HS256'] });
    }

    static generateResetPasswordToken(payload) {
        return jwt.sign(payload, getResetPasswordSecret(), {
            expiresIn: '15m',
            algorithm: 'HS256',
        });
    }

    static verifyResetPasswordToken(token) {
        return jwt.verify(token, getResetPasswordSecret(), { algorithms: ['HS256'] });
    }
}

module.exports = JwtUtils;