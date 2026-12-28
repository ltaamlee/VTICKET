/*
    Cấu hình cổng thanh toán: Môi trường, các cổng thanh toán: Momo, VNPay, PayOS
    Tỷ lệ phí sàn: Default 2%
    Phân trang
    Roll Base Access
*/

const adminSystemService = require('../../../services/admin/adminSystem.service');
const asyncHandler = require('../../../utils/asyncHandler');
const sendResponse = require('../../../utils/sendResponse');

class AdminSystemController {
    constructor(service = adminSystemService) {
        this.adminSystemService = service;
    }

    getSettings = asyncHandler(async (req, res) => {
        const result = await this.adminSystemService.getSettings();
        return sendResponse(res, 200, "Lấy cấu hình hệ thống thành công", result);
    });

    getPublicSettings = asyncHandler(async (req, res) => {
        const settings = await this.adminSystemService.getSettings();
        const general = settings?.general ?? {};
        const appearance = settings?.appearance ?? {};
        const localization = settings?.localization ?? {};

        const { normalizePasswordPolicy } = require('../../../shared/passwordPolicy');
        const passwordPolicy = normalizePasswordPolicy(settings?.security?.password);

        return sendResponse(res, 200, "Lấy cấu hình công khai thành công", {
            title: general.title || "VTicket",
            logoUrl: general.logoUrl || appearance.logoUrl || "",
            theme: general.theme || appearance.theme || "light",
            primaryColor: general.primaryColor || appearance.primaryColor || "#2563EB",
            defaultPageSize: general.defaultPageSize || 10,
            defaultLanguage: localization.defaultLanguage || "vi",
            // Sàn bán lại đang mở hay đóng (để FE ẩn nút bán vé khi cần).
            resaleEnabled: settings?.resale?.enabled !== false,
            passwordPolicy,
        });
    });

    getSetting = asyncHandler(async (req, res) => {
        const { key } = req.params;

        const result = await this.adminSystemService.getSetting(key);

        return sendResponse(res, 200, "Cấu hình theo key thành công", result);
    });

    updateSetting = asyncHandler(async (req, res) => {
        const { key } = req.params;
        const { value } = req.body;

        const setting = await this.adminSystemService.updateSetting(
            key,
            value
        );

        // Xóa cache phân trang khi cấu hình chung được cập nhật.
        if (key === 'general') {
            const { invalidatePageSizeCache } = require('../../../shared/pageSize');
            invalidatePageSizeCache();
        }

        // Cấu hình thông báo vừa thay đổi -> xóa cache để áp dụng ngay
        if (key === 'notification') {
            const { invalidateConfigCache } = require('../../../services/notification/notification.service');
            invalidateConfigCache();
        }

        // Cấu hình resale vừa thay đổi -> xóa cache để áp dụng ngay
        if (key === 'resale') {
            const { invalidateResalePolicyCache } = require('../../../shared/resalePolicy');
            invalidateResalePolicyCache();
        }

        // Cấu hình bảo mật vừa thay đổi -> xóa cache chính sách mật khẩu
        if (key === 'security') {
            const { invalidatePasswordPolicyCache } = require('../../../shared/passwordPolicy');
            invalidatePasswordPolicyCache();
        }

        return sendResponse(res, 200, "Cập nhật cấu hình thành công", setting.value);
    });
}

module.exports = new AdminSystemController();