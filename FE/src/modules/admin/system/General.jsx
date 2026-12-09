import { useEffect, useMemo, useRef, useState } from "react";
import {
    RotateCcw,
    Image,
    Mail,
    Type,
    LoaderCircle,
    List,
    Upload,
    Sun,
    Moon,
    Monitor,
    Palette,
} from "lucide-react";

import Button from "../../../components/common/button/Button";
import { Alert } from "../../../components/common/Arlet";
import { getSettings, updateSettings } from "../services/systemService";
import { useSystemSettings } from "../../../contexts/SystemSettingsContext";
import { apiRequest } from "../../../services/api";
import {
    buildBrandPalette,
    DEFAULT_BRAND_COLOR,
} from "../../../utils/brandColor";

const initialForm = {
    title: "VTicket",
    logoUrl: "",
    supportEmail: "",
    theme: "light",
    primaryColor: DEFAULT_BRAND_COLOR,
    defaultPageSize: 10,
};

const inputClass =
    "w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const themes = [
    {
        value: "light",
        label: "Sáng",
        description: "Nền sáng, chữ tối rõ ràng.",
        icon: Sun,
    },
    {
        value: "dark",
        label: "Tối",
        description: "Nền tối, dịu mắt ban đêm.",
        icon: Moon,
    },
    {
        value: "system",
        label: "Theo hệ thống",
        description: "Tự động theo thiết bị người dùng.",
        icon: Monitor,
    },
];

/**
 * Khung xem truoc mot trang web mau.
 * `palette` la bang mau thuong hieu (50 -> 950) da duoc he thong ap dung.
 */
function PreviewFrame({ theme, palette, form }) {
    const isDark = theme === "dark";

    const surface = isDark ? "#111827" : "#ffffff";
    const surfaceMuted = isDark ? "#1e293b" : "#f8fafc";
    const border = isDark ? "#263041" : "#e2e8f0";
    const text = isDark ? "#f1f5f9" : "#0f172a";
    const textMuted = isDark ? "#94a3b8" : "#64748b";

    const brandText = isDark ? palette["300"] : palette["600"];
    const brandBg = isDark ? palette["600"] : palette["600"];

    return (
        <div
            className="overflow-hidden rounded-xl border"
            style={{
                backgroundColor: surface,
                borderColor: border,
            }}
        >
            {/* Thanh trinh duyet gia lap */}
            <div
                className="flex items-center gap-2 border-b px-3 py-2"
                style={{
                    backgroundColor: surfaceMuted,
                    borderColor: border,
                }}
            >
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />

                <div
                    className="ml-2 flex-1 truncate rounded-md px-2.5 py-0.5 text-[11px]"
                    style={{
                        backgroundColor: surface,
                        borderColor: border,
                        color: textMuted,
                    }}
                >
                    https://vticket.vn
                </div>
            </div>

            {/* Header gia lap */}
            <div
                className="flex items-center justify-between border-b px-4 py-3"
                style={{
                    backgroundColor: isDark ? "#0b1120" : palette["50"],
                    borderColor: border,
                }}
            >
                <div className="flex min-w-0 items-center gap-2">
                    {form.logoUrl ? (
                        <img
                            src={form.logoUrl}
                            alt="Logo website"
                            className="h-8 w-auto max-w-[120px] object-contain"
                        />
                    ) : (
                        <div
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white"
                            style={{ backgroundColor: brandBg }}
                        >
                            {(form.title || "V").charAt(0).toUpperCase()}
                        </div>
                    )}

                    <span
                        className="truncate text-base font-black tracking-tight"
                        style={{ color: brandText }}
                    >
                        {form.title || "VTICKET"}
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <span
                        className="hidden h-2.5 w-16 rounded-full sm:inline-block"
                        style={{ backgroundColor: border }}
                    />

                    <span
                        className="rounded-md px-2.5 py-1 text-[10px] font-semibold text-white"
                        style={{ backgroundColor: brandBg }}
                    >
                        Đăng nhập
                    </span>
                </div>
            </div>

            {/* Noi dung gia lap */}
            <div className="space-y-3 px-4 py-4">
                <div className="space-y-1.5">
                    <div
                        className="h-3 w-1/2 rounded"
                        style={{ backgroundColor: border }}
                    />
                    <div
                        className="h-2.5 w-3/4 rounded"
                        style={{ backgroundColor: surfaceMuted }}
                    />
                </div>

                <div className="grid grid-cols-3 gap-2">
                    {[0, 1, 2].map((index) => (
                        <div
                            key={index}
                            className="h-12 rounded-lg border"
                            style={{
                                backgroundColor: surfaceMuted,
                                borderColor: border,
                            }}
                        />
                    ))}
                </div>

                <div className="flex gap-2">
                    <span
                        className="rounded-md px-3 py-1.5 text-[10px] font-semibold text-white"
                        style={{ backgroundColor: brandBg }}
                    >
                        Mua vé
                    </span>

                    <span
                        className="rounded-md border px-3 py-1.5 text-[10px] font-semibold"
                        style={{
                            borderColor: border,
                            color: textMuted,
                        }}
                    >
                        Chi tiết
                    </span>
                </div>
            </div>
        </div>
    );
}

function General({ onAlert }) {
    const { updateLocalSettings } = useSystemSettings();
    const [form, setForm] = useState(initialForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const logoInputRef = useRef(null);

    // Bang mau thuong hieu dung cho xem truoc
    const palette = useMemo(
        () => buildBrandPalette(form.primaryColor || DEFAULT_BRAND_COLOR).palette,
        [form.primaryColor]
    );

    // Tai cau hinh he thong
    const loadSettings = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getSettings();
            const settings = response?.data ?? response;

            const general = settings?.general ?? {};
            const appearance = settings?.appearance ?? {};

            setForm({
                ...initialForm,
                ...appearance,
                ...general,
                theme: general.theme ?? appearance.theme ?? initialForm.theme,
                primaryColor:
                    general.primaryColor ??
                    appearance.primaryColor ??
                    initialForm.primaryColor,
            });
        } catch (err) {
            setError(
                err.message || "Không thể tải cấu hình hệ thống."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSettings();
    }, []);

    // Tai logo tu may tinh len Cloudinary qua route dung chung
    const handleLogoUpload = async (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/gif",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            setError("Vui lòng chọn ảnh JPG, PNG, GIF hoặc WEBP.");
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Dung lượng logo tối đa là 5 MB.");
            e.target.value = "";
            return;
        }

        try {
            setError("");
            const formData = new FormData();
            formData.append("file", file);
            formData.append("folder", "vticket/system");

            const response = await apiRequest("/upload/image", {
                method: "POST",
                body: formData,
            });

            const uploadedUrl = response?.data?.url || response?.url;
            if (!uploadedUrl) {
                throw new Error("Không nhận được đường dẫn ảnh từ máy chủ.");
            }

            setForm((prev) => ({
                ...prev,
                logoUrl: uploadedUrl,
            }));
        } catch (err) {
            setError(err.message || "Không thể tải logo lên máy chủ.");
        } finally {
            e.target.value = "";
        }
    };

    // Dat lai logo
    const handleResetLogo = () => {
        setForm((prev) => ({
            ...prev,
            logoUrl: "",
        }));

        if (logoInputRef.current) {
            logoInputRef.current.value = "";
        }

        setError("");
    };

    // Thay doi du lieu
    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));

        setError("");
    };

    // Luu cau hinh
    const handleSave = async (e) => {
        e.preventDefault();
        setError("");

        const title = form.title.trim();
        const logoUrl = form.logoUrl.trim();
        const supportEmail = form.supportEmail.trim();
        const primaryColor = form.primaryColor.trim();
        const defaultPageSize = Number(form.defaultPageSize);

        if (!title) {
            setError("Tên website không được để trống.");
            return;
        }

        const isValidLogo =
            /^https?:\/\/.+/i.test(logoUrl) ||
            /^data:image\/(png|jpeg|gif|webp);base64,/i.test(logoUrl);

        if (logoUrl && !isValidLogo) {
            setError("Logo phải là đường dẫn ảnh hợp lệ hoặc ảnh được tải lên.");
            return;
        }

        if (
            supportEmail &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)
        ) {
            setError("Email hỗ trợ không hợp lệ.");
            return;
        }

        if (!["light", "dark", "system"].includes(form.theme)) {
            setError("Chế độ giao diện không hợp lệ.");
            return;
        }

        if (!/^#[0-9A-Fa-f]{6}$/.test(primaryColor)) {
            setError("Mã màu chủ đạo không hợp lệ.");
            return;
        }

        if (
            form.defaultPageSize === "" ||
            !Number.isInteger(defaultPageSize) ||
            defaultPageSize < 1 ||
            defaultPageSize > 100
        ) {
            setError("Số dòng mỗi trang phải từ 1 đến 100.");
            return;
        }

        try {
            setSaving(true);

            await updateSettings("general", {
                title,
                logoUrl,
                supportEmail,
                theme: form.theme,
                primaryColor,
                defaultPageSize,
            });

            updateLocalSettings({
                title,
                logoUrl,
                supportEmail,
                theme: form.theme,
                primaryColor,
                defaultPageSize,
            });

            onAlert?.({
                variant: "success",
                message: "Cập nhật cấu hình chung thành công.",
            });
        } catch (err) {
            setError(err.message || "Không thể lưu cấu hình.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-16 text-gray-500">
                <LoaderCircle size={22} className="mr-2 animate-spin" />
                Đang tải cấu hình...
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {error && (
                <Alert variant="error">{error}</Alert>
            )}

            <form onSubmit={handleSave} className="space-y-6">
                {/* THONG TIN WEBSITE */}
                <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-6 border-b border-gray-100 pb-4">
                        <h3 className="text-lg font-semibold text-gray-800">
                            Thông tin website
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                            Quản lý tên và logo nhận diện của VTICKET.
                        </p>
                    </div>

                    <div className="grid gap-8 md:grid-cols-2">
                        {/* Cot trai: Ten website + Upload Logo */}
                        <div className="space-y-6">
                            <div>
                                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                                    <Type size={16} />
                                    Tên website
                                </label>

                                <input
                                    type="text"
                                    name="title"
                                    value={form.title}
                                    onChange={handleChange}
                                    placeholder="Nhập tên website"
                                    maxLength={100}
                                    required
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                                    <Image size={16} />
                                    Logo website
                                </label>

                                <div className="flex h-32 w-full items-center justify-center overflow-hidden rounded-lg border border-dashed border-gray-300 bg-gray-50 p-3">
                                    {form.logoUrl ? (
                                        <img
                                            src={form.logoUrl}
                                            alt="Logo website"
                                            className="h-full w-full object-contain"
                                        />
                                    ) : (
                                        <Image
                                            size={44}
                                            className="text-gray-300"
                                        />
                                    )}
                                </div>

                                <input
                                    ref={logoInputRef}
                                    type="file"
                                    accept="image/png,image/jpeg,image/gif,image/webp"
                                    onChange={handleLogoUpload}
                                    className="hidden"
                                />

                                <div className="mt-4 flex flex-wrap justify-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            logoInputRef.current?.click()
                                        }
                                        className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                                    >
                                        <Upload size={16} />
                                        Tải ảnh lên
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleResetLogo}
                                        className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-200"
                                    >
                                        <RotateCcw size={16} />
                                        Đặt lại
                                    </button>
                                </div>

                                <p className="mt-3 text-center text-xs text-gray-500">
                                    JPG, PNG, GIF hoặc WEBP. Tối đa 5 MB.
                                </p>
                            </div>
                        </div>

                        {/* Xem truoc hien thi */}
                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                                <Monitor size={16} />
                                Xem trước hiển thị
                            </label>

                            <div className="flex flex-col justify-center rounded-xl border border-gray-200 px-5 py-6">
                                <div className="w-full max-w-lg overflow-hidden rounded-xl border border-gray-200 shadow-sm">
                                    <PreviewFrame
                                        theme="light"
                                        palette={palette}
                                        form={form}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* THONG TIN LIEN HE */}
                <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-6 border-b border-gray-100 pb-4">
                        <h3 className="text-lg font-semibold text-gray-800">
                            Thông tin liên hệ
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                            Cấu hình địa chỉ email hỗ trợ người dùng.
                        </p>
                    </div>

                    <div className="max-w-xl">
                        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                            <Mail size={16} />
                            Email hỗ trợ
                        </label>

                        <input
                            type="email"
                            name="supportEmail"
                            value={form.supportEmail}
                            onChange={handleChange}
                            placeholder="support@vticket.com"
                            className={inputClass}
                        />
                    </div>
                </section>

                {/* GIAO DIEN WEBSITE */}
                <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-6 border-b border-gray-100 pb-4">
                        <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-800">
                            <Palette size={20} />
                            Giao diện website
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                            Tùy chỉnh chủ đề và màu sắc nhận diện của VTICKET.
                            Màu chủ đạo được áp dụng cho toàn bộ nút, liên kết và
                            điểm nhấn trên hệ thống.
                        </p>
                    </div>

                    {/* Che do giao dien */}
                    <div className="mb-8">
                        <label className="mb-3 block text-sm font-medium text-gray-700">
                            Chế độ giao diện
                        </label>

                        <div className="grid gap-4 md:grid-cols-3">
                            {themes.map((item) => {
                                const Icon = item.icon;
                                const selected = form.theme === item.value;

                                return (
                                    <button
                                        key={item.value}
                                        type="button"
                                        onClick={() =>
                                            setForm((prev) => ({
                                                ...prev,
                                                theme: item.value,
                                            }))
                                        }
                                        className={`flex items-start gap-3 rounded-lg border p-4 text-left transition ${selected
                                            ? "border-blue-500 bg-blue-50"
                                            : "border-gray-200 hover:border-gray-300"
                                            }`}
                                    >
                                        <Icon
                                            size={21}
                                            className={
                                                selected
                                                    ? "text-blue-600"
                                                    : "text-gray-500"
                                            }
                                        />

                                        <div>
                                            <p className="font-medium text-gray-800">
                                                {item.label}
                                            </p>

                                            <p className="mt-1 text-xs text-gray-500">
                                                {item.description}
                                            </p>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Mau chu dao */}
                    <div className="mb-8">
                        <label className="mb-3 block text-sm font-medium text-gray-700">
                            Màu chủ đạo
                        </label>

                        <div className="flex flex-wrap items-center gap-3">
                            <input
                                type="color"
                                value={form.primaryColor}
                                onChange={(e) => {
                                    const nextColor = e.target.value;

                                    setForm((prev) => ({
                                        ...prev,
                                        primaryColor: nextColor,
                                    }));

                                    // Ap dung ngay vao tai lieu de nguoi dung
                                    // thay mau xem truoc duoc ngay.
                                    updateLocalSettings({
                                        primaryColor: nextColor,
                                    });
                                }}
                                className="h-10 w-16 cursor-pointer rounded-lg border border-gray-300 bg-white p-1"
                                aria-label="Chọn màu chủ đạo"
                            />

                            <input
                                type="text"
                                name="primaryColor"
                                value={form.primaryColor}
                                onChange={handleChange}
                                placeholder="#2563EB"
                                maxLength={7}
                                className={`${inputClass} max-w-[160px] font-mono`}
                            />
                        </div>
                    </div>

                    {/* Xem truoc sang / toi */}
                    <div>

                        <div className="grid gap-5 md:grid-cols-2">
                            <div>
                                <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-gray-500">
                                    <Sun size={13} />
                                    Chế độ sáng
                                </p>

                                <PreviewFrame
                                    theme="light"
                                    palette={palette}
                                    form={form}
                                />
                            </div>

                            <div>
                                <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-gray-500">
                                    <Moon size={13} />
                                    Chế độ tối
                                </p>

                                <PreviewFrame
                                    theme="dark"
                                    palette={palette}
                                    form={form}
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* PHAN TRANG */}
                <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-6 border-b border-gray-100 pb-4">
                        <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-800">
                            <List size={20} />
                            Cấu hình phân trang
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                            Thiết lập số lượng bản ghi mặc định trên mỗi trang.
                        </p>
                    </div>

                    <div className="max-w-xs">
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Số dòng mỗi trang
                        </label>

                        <input
                            type="number"
                            name="defaultPageSize"
                            value={form.defaultPageSize}
                            onChange={handleChange}
                            min="1"
                            max="100"
                            step="1"
                            required
                            className={inputClass}
                        />
                    </div>
                </section>

                {/* NUT THAO TAC */}
                <div className="flex justify-end gap-3">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={loadSettings}
                        disabled={saving}
                    >
                        <RotateCcw size={16} />
                        Tải lại
                    </Button>

                    <Button
                        type="submit"
                        variant="primary"
                        disabled={saving}
                    >
                        {saving ? (
                            <LoaderCircle
                                size={16}
                                className="animate-spin"
                            />
                        ) : null}

                        {saving ? "Đang lưu..." : "Lưu thay đổi"}
                    </Button>
                </div>
            </form>
        </div>
    );
}

export default General;
