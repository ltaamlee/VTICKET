import { useState } from "react";
import ImagePreviewModal from "../../../../components/common/ImagePreviewModal";

/**
 * Hiển thị danh sách ảnh và GIF trong bài đăng / bình luận diễn đàn,
 * cho phép click vào từng ảnh để mở modal phóng to.
 */
export default function ForumMediaGallery({
    mediaUrls = [],
    gifUrl = null,
    containerClassName = "mt-3 flex flex-wrap gap-2",
    imageClassName = "max-h-72 rounded-xl border border-slate-100 object-cover",
    gifClassName = "max-h-60 rounded-xl border border-slate-100 object-cover",
    previewTitle = "Xem ảnh",
}) {
    const [previewImage, setPreviewImage] = useState(null);

    const hasMedia = (mediaUrls?.length || 0) > 0 || Boolean(gifUrl);
    if (!hasMedia) return null;

    const handleOpen = (e, url, title) => {
        e.stopPropagation();
        setPreviewImage({ url, title });
    };

    return (
        <>
            <div className={containerClassName}>
                {mediaUrls?.map((url, idx) => (
                    <button
                        key={`${url}-${idx}`}
                        type="button"
                        onClick={(e) => handleOpen(e, url, previewTitle)}
                        aria-label="Phóng to ảnh"
                        className="group relative cursor-zoom-in overflow-hidden rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                        <img
                            src={url}
                            alt=""
                            className={`${imageClassName} transition-transform duration-200 group-hover:scale-[1.02]`}
                        />
                    </button>
                ))}
                {gifUrl && (
                    <img
                        src={gifUrl}
                        alt="GIF"
                        className={gifClassName}
                    />
                )}
            </div>

            {previewImage && (
                <div onClick={(e) => e.stopPropagation()}>
                    <ImagePreviewModal
                        src={previewImage}
                        onClose={() => setPreviewImage(null)}
                    />
                </div>
            )}
        </>
    );
}
