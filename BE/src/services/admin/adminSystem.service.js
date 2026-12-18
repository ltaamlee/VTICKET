
const prisma = require("../../config/prisma");

const DEFAULT_SETTINGS = {
    general: {
        title: "VTicket",
        logoUrl: "",
        theme: "light",
        primaryColor: "#2563EB",
        defaultPageSize: 10,
    },

    localization: {
        defaultLanguage: "vi",
        supportedLanguages: ["vi", "en"],
    },

    appearance: {
        theme: "light",
        primaryColor: "#2563EB",
        logoUrl: "",
    },

    security: {
        password: {
            minLength: 8,
            requireUppercase: true,
            requireNumber: true,
            requireSpecialChar: false,
        },
        loginProtection: {
            maxFailedAttempts: 5,
            lockoutDuration: 15,
        },
        session: {
            sessionTimeout: 60,
        },
    },

    // Thong bao: chi con phan CO BAN (kenh gui).
    // Khong co danh muc loai thong bao co dinh - moi loai thong bao deu
    // duoc gui ngay lap tuc, khong bieu kien gi.
    notification: {
        channels: {
            email: true,
            inApp: true,
        },
    },

    payment: {
        environment: "SANDBOX",
        platformFeeRate: 2,
        providers: {
            SEPAY: { enabled: true, displayName: "SePay", logo: null },
            MOMO: { enabled: false, displayName: "MoMo", logo: "/images/payment/momo.png" },
            VNPAY: { enabled: false, displayName: "VNPay", logo: "/images/payment/vnpay.png" },
            PAYOS: { enabled: false, displayName: "PayOS", logo: "/images/payment/payos.png" },
        },
    },

    withdraw: {
        minAmount: 50000,
        maxAmount: 500000000,
        feeType: "NONE",
        feeValue: 0,
        maxPendingRequests: 3,
    },

    // Chinh sach san ban lai ve (Admin bat/tat toan he thong).
    // - enabled: cho phep san ban lai hoat dong hay khong.
    // - maxPriceMultiplier: gioi han gia ban lai theo gia goc (1.5 = toi da 150%).
    // - allowOrganizerControl: BTC duoc tu bat/tat resale cho su kien cua minh.
    resale: {
        enabled: true,
        maxPriceMultiplier: 1.5,
        allowOrganizerControl: true,
    },
};

class AdminSystemService {
    // Lấy toàn bộ cấu hình
    async getSettings() {
        const settings = await prisma.systemSetting.findMany();

        const result = { ...DEFAULT_SETTINGS };

        for (const setting of settings) {
            if (Object.hasOwn(DEFAULT_SETTINGS, setting.key)) {
                const defaultValue = DEFAULT_SETTINGS[setting.key];
                const value = setting.value || {};

                if (setting.key === "payment") {
                    result.payment = {
                        ...defaultValue,
                        ...value,
                        providers: {
                            ...defaultValue.providers,
                            ...(value.providers || {}),
                        },
                    };
                    continue;
                }

                // Thong bao: chi tra ve phan CO BAN (kenh gui).
                // Bo qua "events" cu (khong con dung dau).
                if (setting.key === "notification") {
                    result.notification = {
                        channels: {
                            ...defaultValue.channels,
                            ...(value.channels || {}),
                        },
                    };
                    continue;
                }

                result[setting.key] = value;
            }
        }

        return result;
    }

    // Lấy cấu hình theo nhóm
    async getSetting(key) {
        if (!Object.hasOwn(DEFAULT_SETTINGS, key)) {
            const error = new Error("Nhóm cấu hình không tồn tại.");
            error.statusCode = 404;
            throw error;
        }

        const setting = await prisma.systemSetting.findUnique({
            where: { key },
        });

        if (!setting) return DEFAULT_SETTINGS[key];

        if (key === "payment") {
            return {
                ...DEFAULT_SETTINGS.payment,
                ...setting.value,
                providers: {
                    ...DEFAULT_SETTINGS.payment.providers,
                    ...(setting.value?.providers || {}),
                },
            };
        }

        // Thong bao: chi phan CO BAN (kenh gui), bo qua "events" cu.
        if (key === "notification") {
            return {
                channels: {
                    ...DEFAULT_SETTINGS.notification.channels,
                    ...(setting.value?.channels || {}),
                },
            };
        }

        return setting.value;
    }

    // Cập nhật cấu hình
    async updateSetting(key, value) {
        if (!Object.hasOwn(DEFAULT_SETTINGS, key)) {
            const error = new Error("Nhóm cấu hình không tồn tại.");
            error.statusCode = 404;
            throw error;
        }

        if (
            !value ||
            typeof value !== "object" ||
            Array.isArray(value)
        ) {
            const error = new Error("Dữ liệu cấu hình không hợp lệ.");
            error.statusCode = 400;
            throw error;
        }

        this.validateSetting(key, value);

        const currentSetting = await prisma.systemSetting.findUnique({
            where: { key },
        });

        const currentValue =
            currentSetting?.value ?? DEFAULT_SETTINGS[key];

        const mergedValue = {
            ...currentValue,
            ...value,
        };

        // Merge cấu hình thanh toán
        if (key === "payment") {
            const currentProviders = currentValue.providers || {};
            const nextProviders = {};

            for (const providerKey of new Set([
                ...Object.keys(currentProviders),
                ...Object.keys(value.providers || {}),
            ])) {
                nextProviders[providerKey] = {
                    ...(currentProviders[providerKey] || {}),
                    ...((value.providers || {})[providerKey] || {}),
                };
            }

            mergedValue.providers = nextProviders;

            // Xoa cau hinh vi dien tu (khong con dung dau).
            delete mergedValue.wallet;
        }

        // Merge cấu hình bảo mật
        if (key === "security") {
            mergedValue.password = {
                ...currentValue.password,
                ...(value.password || {}),
            };

            mergedValue.loginProtection = {
                ...currentValue.loginProtection,
                ...(value.loginProtection || {}),
            };

            mergedValue.session = {
                ...currentValue.session,
                ...(value.session || {}),
            };
        }

        // Merge cau hinh thong bao (chi co kenh gui)
        if (key === "notification") {
            mergedValue.channels = {
                ...currentValue.channels,
                ...(value.channels || {}),
            };

            // Xoa "events" cu (khong con dung dau).
            delete mergedValue.events;
        }

        return prisma.systemSetting.upsert({
            where: { key },
            update: {
                value: mergedValue,
            },
            create: {
                key,
                value: mergedValue,
            },
        });
    }

    // Kiểm tra dữ liệu cấu hình
    validateSetting(key, value) {
        // GENERAL
        if (key === "general") {
            const {
                title,
                logoUrl,
                theme,
                primaryColor,
                defaultPageSize,
            } = value;

            if (
                title !== undefined &&
                typeof title !== "string"
            ) {
                throw this.validationError(
                    "Tên website không hợp lệ."
                );
            }

            if (
                logoUrl !== undefined &&
                typeof logoUrl !== "string"
            ) {
                throw this.validationError(
                    "Logo URL không hợp lệ."
                );
            }

            if (
                theme !== undefined &&
                !["light", "dark", "system"].includes(theme)
            ) {
                throw this.validationError(
                    "Giao diện không hợp lệ."
                );
            }

            if (
                primaryColor !== undefined &&
                (
                    typeof primaryColor !== "string" ||
                    !/^#[0-9A-Fa-f]{6}$/.test(primaryColor)
                )
            ) {
                throw this.validationError(
                    "Mã màu không hợp lệ."
                );
            }

            if (
                defaultPageSize !== undefined &&
                (
                    !Number.isInteger(defaultPageSize) ||
                    defaultPageSize < 1 ||
                    defaultPageSize > 100
                )
            ) {
                throw this.validationError(
                    "Số lượng bản ghi mỗi trang phải từ 1 đến 100."
                );
            }
        }

        // PAYMENT
        if (key === "payment") {
            const {
                platformFeeRate,
                environment,
                providers,
            } = value;

            if (
                platformFeeRate !== undefined &&
                (
                    typeof platformFeeRate !== "number" ||
                    platformFeeRate < 0 ||
                    platformFeeRate > 100
                )
            ) {
                throw this.validationError(
                    "Tỷ lệ phí sàn phải nằm trong khoảng 0–100."
                );
            }

            if (
                environment !== undefined &&
                !["SANDBOX", "PRODUCTION"].includes(environment)
            ) {
                throw this.validationError(
                    "Môi trường thanh toán không hợp lệ."
                );
            }

            if (
                providers !== undefined &&
                (
                    !providers ||
                    typeof providers !== "object" ||
                    Array.isArray(providers)
                )
            ) {
                throw this.validationError(
                    "Danh sách cổng thanh toán không hợp lệ."
                );
            }

            for (const provider of Object.values(providers || {})) {
                if (
                    !provider ||
                    typeof provider.enabled !== "boolean"
                ) {
                    throw this.validationError(
                        "Trạng thái cổng thanh toán phải là true hoặc false."
                    );
                }
            }
        }

        // LOCALIZATION
        if (key === "localization") {
            if (
                value.defaultLanguage !== undefined &&
                typeof value.defaultLanguage !== "string"
            ) {
                throw this.validationError(
                    "Ngôn ngữ mặc định không hợp lệ."
                );
            }

            if (
                value.supportedLanguages !== undefined &&
                (
                    !Array.isArray(value.supportedLanguages) ||
                    value.supportedLanguages.length === 0 ||
                    !value.supportedLanguages.every(
                        (language) => typeof language === "string"
                    )
                )
            ) {
                throw this.validationError(
                    "Danh sách ngôn ngữ không hợp lệ."
                );
            }
        }

        // APPEARANCE
        if (key === "appearance") {
            if (
                value.theme !== undefined &&
                !["light", "dark", "system"].includes(value.theme)
            ) {
                throw this.validationError(
                    "Giao diện không hợp lệ."
                );
            }

            if (
                value.primaryColor !== undefined &&
                (
                    typeof value.primaryColor !== "string" ||
                    !/^#[0-9A-Fa-f]{6}$/.test(value.primaryColor)
                )
            ) {
                throw this.validationError(
                    "Mã màu không hợp lệ."
                );
            }

            if (
                value.logoUrl !== undefined &&
                typeof value.logoUrl !== "string"
            ) {
                throw this.validationError(
                    "Logo URL không hợp lệ."
                );
            }
        }

        // SECURITY
        if (key === "security") {
            const {
                password,
                loginProtection,
                session,
            } = value;

            if (password !== undefined) {
                if (
                    !password ||
                    typeof password !== "object" ||
                    Array.isArray(password)
                ) {
                    throw this.validationError(
                        "Chính sách mật khẩu không hợp lệ."
                    );
                }

                if (
                    password.minLength !== undefined &&
                    (
                        !Number.isInteger(password.minLength) ||
                        password.minLength < 8 ||
                        password.minLength > 32
                    )
                ) {
                    throw this.validationError(
                        "Độ dài mật khẩu phải từ 8 đến 32 ký tự."
                    );
                }

                for (const field of [
                    "requireUppercase",
                    "requireNumber",
                    "requireSpecialChar",
                ]) {
                    if (
                        password[field] !== undefined &&
                        typeof password[field] !== "boolean"
                    ) {
                        throw this.validationError(
                            "Chính sách mật khẩu phải có giá trị true hoặc false."
                        );
                    }
                }
            }

            if (loginProtection !== undefined) {
                if (
                    !loginProtection ||
                    typeof loginProtection !== "object" ||
                    Array.isArray(loginProtection)
                ) {
                    throw this.validationError(
                        "Cấu hình bảo vệ đăng nhập không hợp lệ."
                    );
                }

                if (
                    loginProtection.maxFailedAttempts !== undefined &&
                    (
                        !Number.isInteger(loginProtection.maxFailedAttempts) ||
                        loginProtection.maxFailedAttempts < 1 ||
                        loginProtection.maxFailedAttempts > 20
                    )
                ) {
                    throw this.validationError(
                        "Số lần đăng nhập sai phải từ 1 đến 20."
                    );
                }

                if (
                    loginProtection.lockoutDuration !== undefined &&
                    (
                        !Number.isInteger(loginProtection.lockoutDuration) ||
                        loginProtection.lockoutDuration < 1 ||
                        loginProtection.lockoutDuration > 1440
                    )
                ) {
                    throw this.validationError(
                        "Thời gian khóa tài khoản phải từ 1 đến 1440 phút."
                    );
                }
            }

            if (session !== undefined) {
                if (
                    !session ||
                    typeof session !== "object" ||
                    Array.isArray(session)
                ) {
                    throw this.validationError(
                        "Cấu hình phiên đăng nhập không hợp lệ."
                    );
                }

                if (
                    session.sessionTimeout !== undefined &&
                    (
                        !Number.isInteger(session.sessionTimeout) ||
                        session.sessionTimeout < 5 ||
                        session.sessionTimeout > 1440
                    )
                ) {
                    throw this.validationError(
                        "Thời gian phiên đăng nhập phải từ 5 đến 1440 phút."
                    );
                }
            }
        }

        // NOTIFICATION - chi con phan CO BAN (kenh gui), khong co danh muc loai.
        if (key === "notification") {
            if (value.channels !== undefined) {
                if (
                    !value.channels ||
                    typeof value.channels !== "object" ||
                    Array.isArray(value.channels)
                ) {
                    throw this.validationError(
                        "Cấu hình thông báo không hợp lệ."
                    );
                }

                for (const enabled of Object.values(value.channels)) {
                    if (typeof enabled !== "boolean") {
                        throw this.validationError(
                            "Trạng thái thông báo phải là true hoặc false."
                        );
                    }
                }

                // Chi chap nhan cac kenh da dinh nghia.
                const validChannels = ["email", "inApp"];
                for (const channel of Object.keys(value.channels)) {
                    if (!validChannels.includes(channel)) {
                        throw this.validationError(
                            `Kênh thông báo "${channel}" không hợp lệ.`
                        );
                    }
                }
            }
        }

        // WITHDRAW - chính sách rút tiền từ ví
        if (key === "withdraw") {
            const { minAmount, maxAmount, feeType, feeValue, maxPendingRequests } = value;

            const isMoney = (v) =>
                typeof v === "number" && Number.isFinite(v) && v >= 0;

            if (minAmount !== undefined && (!isMoney(minAmount) || minAmount < 0)) {
                throw this.validationError("Hạn mức rút tối thiểu không hợp lệ.");
            }

            if (maxAmount !== undefined && (!isMoney(maxAmount) || maxAmount <= 0)) {
                throw this.validationError("Hạn mức rút tối đa không hợp lệ.");
            }

            if (
                minAmount !== undefined &&
                maxAmount !== undefined &&
                minAmount > maxAmount
            ) {
                throw this.validationError("Hạn mức tối thiểu không được lớn hơn hạn mức tối đa.");
            }

            if (
                feeType !== undefined &&
                !["NONE", "FIXED", "PERCENT"].includes(feeType)
            ) {
                throw this.validationError("Loại phí rút tiền không hợp lệ.");
            }

            if (feeValue !== undefined && !isMoney(feeValue)) {
                throw this.validationError("Giá trị phí rút tiền không hợp lệ.");
            }

            if (feeType === "PERCENT" && feeValue !== undefined && feeValue > 100) {
                throw this.validationError("Phí phần trăm không được vượt quá 100%.");
            }

            if (
                maxPendingRequests !== undefined &&
                (
                    !Number.isInteger(maxPendingRequests) ||
                    maxPendingRequests < 1 ||
                    maxPendingRequests > 50
                )
            ) {
                throw this.validationError(
                    "Số yêu cầu rút chờ xử lý tối đa phải từ 1 đến 50."
                );
            }
        }

        // RESALE - chính sách sàn bán lại vé
        if (key === "resale") {
            const { enabled, maxPriceMultiplier, allowOrganizerControl } = value;

            if (enabled !== undefined && typeof enabled !== "boolean") {
                throw this.validationError(
                    "Trạng thái sàn bán lại phải là true hoặc false."
                );
            }

            if (
                maxPriceMultiplier !== undefined &&
                (
                    typeof maxPriceMultiplier !== "number" ||
                    !Number.isFinite(maxPriceMultiplier) ||
                    maxPriceMultiplier < 1 ||
                    maxPriceMultiplier > 10
                )
            ) {
                throw this.validationError(
                    "Hệ số giá bán lại tối đa phải từ 1 đến 10."
                );
            }

            if (
                allowOrganizerControl !== undefined &&
                typeof allowOrganizerControl !== "boolean"
            ) {
                throw this.validationError(
                    "Quyền cấu hình resale của Ban tổ chức phải là true hoặc false."
                );
            }
        }
    }

    // Tạo lỗi validation
    validationError(message) {
        const error = new Error(message);
        error.statusCode = 400;
        return error;
    }
}

module.exports = new AdminSystemService();