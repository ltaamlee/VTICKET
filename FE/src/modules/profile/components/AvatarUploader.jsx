import { useRef, useState, useEffect } from "react";
import { Camera, UploadCloud, Loader2 } from "lucide-react";

import FormPanel from "../../../components/common/form/FormPanel";
import { useAuth } from "../../../contexts/AuthContext";
import { useAlert } from "../../../contexts/AlertContext";
import { uploadAvatar } from "../services/profileService";

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"];

export default function AvatarUploader({ profile, loading = false, onAvatarUpdated }) {
    const { user: authUser, updateUser } = useAuth();
    const { showAlert } = useAlert();

    const fileInputRef = useRef(null);
    const [showModal, setShowModal] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [filePreview, setFilePreview] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");
    const [isDragging, setIsDragging] = useState(false);

    const avatarUrl = profile?.avatar || authUser?.avatar || null;
    const displayName = profile?.fullName || profile?.username || authUser?.fullName || "U";
    const avatarText = displayName.charAt(0).toUpperCase();

    useEffect(() => {
        return () => {
            if (filePreview) URL.revokeObjectURL(filePreview);
        };
    }, [filePreview]);

    const clearSelectedFile = () => {
        if (filePreview) URL.revokeObjectURL(filePreview);
        setSelectedFile(null);
        setFilePreview(null);
        setError("");
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const handleClose = () => {
        if (uploading) return;
        setShowModal(false);
        clearSelectedFile();
        setIsDragging(false);
    };

    const handleFile = (file) => {
        if (!file) return;
        setError("");

        if (!ACCEPTED_TYPES.includes(file.type)) {
            setError("Vui lòng chọn ảnh định dạng PNG, JPG, JPEG, WEBP hoặc GIF");
            return;
        }

        if (file.size > MAX_AVATAR_SIZE) {
            setError("Dung lượng ảnh tối đa là 5MB. Vui lòng chọn ảnh nhỏ hơn");
            return;
        }

        if (filePreview) URL.revokeObjectURL(filePreview);
        setSelectedFile(file);
        setFilePreview(URL.createObjectURL(file));
    };

    const handleFileSelect = (e) => handleFile(e.target.files?.[0]);

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFile(e.dataTransfer.files?.[0]);
    };

    const handleUpload = async () => {
        if (!selectedFile) {
            setError("Vui lòng chọn tệp hình ảnh trước khi tải lên");
            return;
        }

        setUploading(true);
        setError("");

        try {
            const response = await uploadAvatar(selectedFile);
            const updated = response?.data || {};

            onAvatarUpdated?.(updated);
            updateUser({
                avatar: updated.avatar,
                fullName: updated.fullName ?? authUser?.fullName,
            });

            handleClose();
            showAlert("success", "Cập nhật ảnh đại diện thành công!");
        } catch (err) {
            setError(err.message || "Tải ảnh đại diện thất bại. Vui lòng thử lại");
        } finally {
            setUploading(false);
        }
    };

    return (
        <>
            <div className="flex flex-col gap-4 border-b border-gray-100 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                    <div className="relative shrink-0">
                        {avatarUrl ? (
                            <img
                                src={avatarUrl}
                                alt="Ảnh đại diện"
                                className="h-20 w-20 rounded-full object-cover ring-4 ring-blue-50"
                            />
                        ) : (
                            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-600 text-2xl font-bold text-white ring-4 ring-blue-50">
                                {avatarText}
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={() => setShowModal(true)}
                            disabled={loading}
                            title="Đổi ảnh đại diện"
                            aria-label="Đổi ảnh đại diện"
                            className="absolute -bottom-0.5 -right-0.5 rounded-full bg-white p-2 text-gray-600 shadow-sm ring-1 ring-gray-200 transition hover:text-blue-600 disabled:opacity-50"
                        >
                            <Camera className="h-4 w-4" />
                        </button>
                    </div>

                    <div>
                        <p className="text-sm font-semibold text-gray-800">
                            Ảnh đại diện
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500">
                            PNG, JPG, WEBP hoặc GIF · Tối đa 5MB
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setShowModal(true)}
                    disabled={loading}
                    className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Camera className="h-4 w-4 text-gray-500" />
                    Thay đổi ảnh
                </button>
            </div>

            {showModal && (
                <FormPanel
                    icon={Camera}
                    title="Cập nhật ảnh đại diện"
                    onClose={handleClose}
                    loading={uploading}
                    error={error}
                    size="md"
                    showFooter={false}
                >
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png, image/jpeg, image/jpg, image/webp, image/gif"
                        onChange={handleFileSelect}
                        className="hidden"
                    />

                    {filePreview ? (
                        <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 text-center">
                            <div className="relative mx-auto mb-3 h-28 w-28 overflow-hidden rounded-full ring-4 ring-white shadow-md">
                                <img
                                    src={filePreview}
                                    alt="Xem trước ảnh đại diện"
                                    className="h-full w-full object-cover"
                                />
                            </div>
                            <p className="mx-auto max-w-xs truncate text-sm font-semibold text-gray-800">
                                {selectedFile?.name}
                            </p>
                            <p className="mb-4 text-xs text-gray-500">
                                {selectedFile
                                    ? (selectedFile.size / (1024 * 1024)).toFixed(2)
                                    : 0}{" "}
                                MB
                            </p>

                            <div className="flex items-center justify-center gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={uploading}
                                    className="rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Chọn ảnh khác
                                </button>
                                <button
                                    type="button"
                                    onClick={handleUpload}
                                    disabled={uploading}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {uploading ? (
                                        <>
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                            Đang lưu...
                                        </>
                                    ) : (
                                        <>
                                            <UploadCloud className="h-4 w-4" />
                                            Tải lên &amp; Lưu
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current?.click()}
                            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                                isDragging
                                    ? "scale-[1.01] border-blue-500 bg-blue-50/70"
                                    : "border-gray-200 bg-gray-50/50 hover:border-blue-400 hover:bg-blue-50/30"
                            }`}
                        >
                            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                                <UploadCloud className="h-6 w-6" />
                            </div>
                            <p className="text-sm font-semibold text-gray-800">
                                Kéo thả ảnh vào đây hoặc{" "}
                                <span className="text-blue-600 underline">
                                    chọn từ thiết bị
                                </span>
                            </p>
                            <p className="mt-1 text-xs text-gray-400">
                                Định dạng hỗ trợ: PNG, JPG, JPEG, WEBP, GIF (Tối đa 5MB)
                            </p>
                        </div>
                    )}

                    <div className="flex justify-end border-t border-gray-100 pt-4">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={uploading}
                            className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                        >
                            Đóng
                        </button>
                    </div>
                </FormPanel>
            )}
        </>
    );
}
