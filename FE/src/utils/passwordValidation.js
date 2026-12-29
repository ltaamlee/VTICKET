export const DEFAULT_PASSWORD_POLICY = {
    minLength: 8,
    requireUppercase: true,
    requireNumber: true,
    requireSpecialChar: true,
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SPECIAL_CHAR_REGEX = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/;

/**
 * Kiểm tra định dạng email. Trả về chuỗi lỗi hoặc null nếu hợp lệ.
 */
export function validateEmail(email) {
    const trimmed = typeof email === "string" ? email.trim() : "";
    if (!trimmed) {
        return "Vui lòng nhập địa chỉ email";
    }
    if (!EMAIL_REGEX.test(trimmed)) {
        return "Địa chỉ email không đúng định dạng";
    }
    return null;
}

/**
 * Kiểm tra mật khẩu và xác nhận mật khẩu theo chính sách hệ thống.
 * Trả về chuỗi lỗi đầu tiên hoặc null nếu hợp lệ.
 */
export function validatePassword(
    password,
    confirmPassword,
    policy = DEFAULT_PASSWORD_POLICY,
    {
        label = "Mật khẩu",
        mismatchMessage = "Xác nhận mật khẩu không khớp",
    } = {}
) {
    const mergedPolicy = { ...DEFAULT_PASSWORD_POLICY, ...(policy || {}) };
    const minLength = Number(mergedPolicy.minLength) || DEFAULT_PASSWORD_POLICY.minLength;

    if (!password) {
        return `Vui lòng nhập ${label.toLowerCase()}`;
    }

    if (password.length < minLength) {
        return `${label} phải có tối thiểu ${minLength} ký tự`;
    }

    if (mergedPolicy.requireUppercase && !/[A-Z]/.test(password)) {
        return `${label} phải chứa ít nhất 1 chữ cái in hoa (A-Z)`;
    }

    if (mergedPolicy.requireNumber && !/[0-9]/.test(password)) {
        return `${label} phải chứa ít nhất 1 chữ số (0-9)`;
    }

    if (mergedPolicy.requireSpecialChar && !SPECIAL_CHAR_REGEX.test(password)) {
        return `${label} phải chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*...)`;
    }

    if (password !== confirmPassword) {
        return mismatchMessage;
    }

    return null;
}

/**
 * Tạo chuỗi mô tả ngắn các yêu cầu mật khẩu từ chính sách hệ thống.
 */
export function getPasswordRequirementText(policy = DEFAULT_PASSWORD_POLICY) {
    const merged = { ...DEFAULT_PASSWORD_POLICY, ...(policy || {}) };
    const parts = [`tối thiểu ${merged.minLength} ký tự`];
    if (merged.requireUppercase) parts.push("1 chữ hoa");
    if (merged.requireNumber) parts.push("1 chữ số");
    if (merged.requireSpecialChar) parts.push("1 ký tự đặc biệt");
    return `Mật khẩu cần có ${parts.join(", ")}.`;
}

