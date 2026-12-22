import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    EyeOff,
    MoreHorizontal,
    Pencil,
    Trash2,
} from "lucide-react";
import AuthorBadge from "../common/AuthorBadge";
import { canEditPost } from "../../utils/forumHelpers";
import PostActionBar from "./PostActionBar";
import ForumMediaGallery from "../common/ForumMediaGallery";

function PostCard({
    post,
    variant = "list",
    onReact,
    reactingPostId = null,
    onEdit,
    onDelete,
    onCommentClick,
    hideEventTag = false,
}) {
    const navigate = useNavigate();
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        if (!menuOpen) return;
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [menuOpen]);

    const isDetail = variant === "detail";
    const postDetailPath = `/forum/${post.id}`;
    const isHidden = post.status === "HIDDEN";
    const isEventOrganizer = Boolean(
        post.event?.organizerId && post.author?.id === post.event.organizerId
    );
    const bodyText = isDetail ? post.content : post.excerpt;

    const handleCardClick = (e) => {
        if (isDetail) return;
        if (e.target.closest("button, a, input, textarea")) {
            return;
        }
        navigate(postDetailPath);
    };

    return (
        <article
            onClick={handleCardClick}
            className={
                isDetail
                    ? "rounded-2xl border border-slate-200/80 bg-white px-5 py-5 shadow-2xs sm:px-6"
                    : "cursor-pointer px-5 py-5 transition-colors hover:bg-slate-50/60 sm:px-6"
            }
        >
            {isDetail && isHidden && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-800">
                    <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Bài viết này đang bị quản trị viên tạm ẩn khỏi cộng đồng.
                </div>
            )}

            <div className="flex items-start justify-between gap-3">
                {/* Header tác giả phong cách Threads: [Avatar] Tên tác giả > Tên sự kiện  Thời gian */}
                <div className="min-w-0 flex-1">
                    <AuthorBadge
                        author={post.author}
                        event={hideEventTag ? null : post.event}
                        createdAt={post.createdAt}
                        updatedAt={post.updatedAt}
                        isEventOrganizer={isEventOrganizer}
                    />
                </div>

                <div className="flex shrink-0 items-center gap-2">
                    {!isDetail && isHidden && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            Đang bị ẩn
                        </span>
                    )}

                    {post.isOwner && (onEdit || onDelete) && (
                        <div ref={menuRef} className="relative text-slate-400">
                            <button
                                type="button"
                                onClick={() => setMenuOpen((prev) => !prev)}
                                title="Tùy chọn bài viết"
                                aria-label="Tùy chọn bài viết"
                                aria-expanded={menuOpen}
                                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-slate-100 hover:text-slate-700"
                            >
                                <MoreHorizontal className="h-4 w-4" />
                            </button>

                            {menuOpen && (
                                <div className="absolute right-0 top-8 z-20 w-36 rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                                    {onEdit && canEditPost(post) && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setMenuOpen(false);
                                                onEdit(post);
                                            }}
                                            className="flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                            Chỉnh sửa
                                        </button>
                                    )}
                                    {onDelete && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setMenuOpen(false);
                                                onDelete(post);
                                            }}
                                            className="flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            Xóa
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <div className="mt-4">
                {bodyText && (
                    <p
                        className={`mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700 ${
                            isDetail ? "wrap-break-word" : "line-clamp-3"
                        }`}
                    >
                        {bodyText}
                    </p>
                )}

                <ForumMediaGallery
                    mediaUrls={post.mediaUrls}
                    gifUrl={post.gifUrl}
                    containerClassName="mt-3 flex flex-wrap gap-2"
                    imageClassName="max-h-72 rounded-xl border border-slate-100 object-cover"
                    gifClassName="max-h-60 rounded-xl border border-slate-100 object-cover"
                    previewTitle="Xem ảnh bài viết"
                />
            </div>

            <div className="mt-3">
                <PostActionBar
                    postId={post.id}
                    reactions={post.reactions}
                    commentCount={post.totalComments ?? post.commentCount ?? 0}
                    disabled={isDetail ? Boolean(reactingPostId) : reactingPostId === post.id}
                    onReact={(type) => (isDetail ? onReact?.(type) : onReact?.(post.id, type))}
                    onCommentClick={onCommentClick}
                />
            </div>
        </article>
    );
}

export default PostCard;
