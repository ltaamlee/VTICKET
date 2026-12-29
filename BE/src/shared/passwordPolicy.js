const prisma = require("../config/prisma");
const { BadRequestException } = require("../exceptions");

const DEFAULT_PASSWORD_POLICY = {
    minLength: 8,
    requireUppercase: true,
    requireNumber: true,
    requireSpecialChar: true,
};

const MIN_LENGTH_BOUND = 6;
const MAX_LENGTH_BOUND = 64;
const CACHE_TTL_MS = 60 * 1000;

let cache = {
    value: null,
    expiresAt: 0,
};

function normalizePasswordPolicy(raw = {}) {
    const parsedMin = Number(raw?.minLength);
    const minLength = Number.isInteger(parsedMin)
        ? Math.min(MAX_LENGTH_BOUND, Math.max(MIN_LENGTH_BOUND, parsedMin))
        : DEFAULT_PASSWORD_POLICY.minLength;

    return {
        minLength,
        requireUppercase:
            typeof raw?.requireUppercase === "boolean"
                ? raw.requireUppercase
                : DEFAULT_PASSWORD_POLICY.requireUppercase,
        requireNumber:
            typeof raw?.requireNumber === "boolean"
                ? raw.requireNumber
                : DEFAULT_PASSWORD_POLICY.requireNumber,
        requireSpecialChar:
            typeof raw?.requireSpecialChar === "boolean"
                ? raw.requireSpecialChar
                : DEFAULT_PASSWORD_POLICY.requireSpecialChar,
    };
}

/**
 * Đọc chính sách mật khẩu từ cấu hình hệ thống ("security.password").
 * Cache trong RAM 60s, xóa cache khi Admin cập nhật cấu hình bảo mật.
 * @returns {Promise<{ minLength: number, requireUppercase: boolean, requireNumber: boolean, requireSpecialChar: boolean }>}
 */
async function getPasswordPolicy() {
    const now = Date.now();
    if (cache.value !== null && cache.expiresAt > now) {
        return cache.value;
    }

    try {
        const setting = await prisma.systemSetting.findUnique({
            where: { key: "security" },
            select: { value: true },
        });

        const policy = normalizePasswordPolicy(setting?.value?.password);
        cache = {
            value: policy,
            expiresAt: now + CACHE_TTL_MS,
        };
        return policy;
    } catch {
        return { ...DEFAULT_PASSWORD_POLICY };
    }
}

function invalidatePasswordPolicyCache() {
    cache = { value: null, expiresAt: 0 };
}

/**
 * @param {string} password
 * @param {string} confirmPassword
 * @param {{ label?: string, mismatchMessage?: string }} [options]
 */
async function validatePassword(
    password,
    confirmPassword,
    {
        label = "Mật khẩu",
        mismatchMessage = "Xác nhận mật khẩu không khớp",
    } = {}
) {
    const policy = await getPasswordPolicy();

    if (!password || typeof password !== "string") {
        throw new BadRequestException(`Vui lòng nhập ${label.toLowerCase()}`);
    }

    if (password.length < policy.minLength) {
        throw new BadRequestException(
            `${label} phải có tối thiểu ${policy.minLength} ký tự`
        );
    }

    if (policy.requireUppercase && !/[A-Z]/.test(password)) {
        throw new BadRequestException(
            `${label} phải chứa ít nhất 1 chữ cái in hoa (A-Z)`
        );
    }

    if (policy.requireNumber && !/[0-9]/.test(password)) {
        throw new BadRequestException(
            `${label} phải chứa ít nhất 1 chữ số (0-9)`
        );
    }

    if (
        policy.requireSpecialChar &&
        !/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)
    ) {
        throw new BadRequestException(
            `${label} phải chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*...)`
        );
    }

    if (password !== confirmPassword) {
        throw new BadRequestException(mismatchMessage);
    }
}

module.exports = {
    DEFAULT_PASSWORD_POLICY,
    normalizePasswordPolicy,
    getPasswordPolicy,
    invalidatePasswordPolicyCache,
    validatePassword,
};

