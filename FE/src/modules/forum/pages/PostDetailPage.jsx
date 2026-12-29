import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ChevronRight } from "lucide-react";
import ConfirmModal from "../../../components/common/ConfirmModal";
import CommentSection from "../components/comment/CommentSection";
import ForumPageShell from "../components/layout/ForumPageShell";
import PostCard from "../components/post/PostCard";
import PostFormModal from "../components/post/PostFormModal";
import { usePostDetail } from "../hooks/usePostDetail";

function PostDetailPage() {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const targetCommentId = searchParams.get("commentId");
    const navigate = useNavigate();
    const {
        isAuthenticated,
        redirectToLogin,
        post,
        loading,
        error,
        notify,
        reacting,
        deleting,
        refreshPost,
        handleReact,
        handleDeletePost,
    } = usePostDetail(id);

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    useEffect(() => {
        if (!targetCommentId) {
            window.scrollTo(0, 0);
        }
    }, [id, targetCommentId]);

    const handlePostUpdated = async () => {
        setIsEditModalOpen(false);
        notify("Đã cập nhật bài viết.", "success");
        await refreshPost({ silent: true });
    };

    const onConfirmDelete = async () => {
        try {
            await handleDeletePost();
        } catch {
            setIsDeleteModalOpen(false);
        }
    };

    return (
        <ForumPageShell onOpenCreate={() => navigate("/forum")}>
            <nav
                aria-label="Đường dẫn"
                className="flex items-center gap-1.5 whitespace-nowrap text-sm text-slate-500"
            >
                <Link
                    to="/forum"
                    className="inline-flex shrink-0 items-center gap-1 font-medium text-slate-600 transition-colors hover:text-blue-600"
                >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Diễn đàn
                </Link>
                {post?.event && (
                    <>
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                        <Link
                            to={`/forum?eventId=${post.event.id}`}
                            title={post.event.name}
                            className="min-w-0 truncate hover:text-blue-600"
                        >
                            {post.event.name}
                        </Link>
                    </>
                )}
            </nav>

            {loading ? (
                <div className="animate-pulse space-y-6 rounded-2xl border border-slate-200 bg-white p-6">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-slate-200" />
                        <div className="space-y-2">
                            <div className="h-4 w-36 rounded bg-slate-200" />
                            <div className="h-3 w-24 rounded bg-slate-100" />
                        </div>
                    </div>
                    <div className="h-7 w-3/4 rounded bg-slate-200" />
                    <div className="space-y-2">
                        <div className="h-4 w-full rounded bg-slate-100" />
                        <div className="h-4 w-full rounded bg-slate-100" />
                        <div className="h-4 w-2/3 rounded bg-slate-100" />
                    </div>
                </div>
            ) : error || !post ? (
                <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
                    <p className="text-base font-medium text-red-600">
                        {error || "Không tìm thấy bài viết."}
                    </p>
                    <Link
                        to="/forum"
                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        Quay lại diễn đàn
                    </Link>
                </div>
            ) : (
                <div className="space-y-6">
                    <PostCard
                        post={post}
                        variant="detail"
                        reactingPostId={reacting ? post.id : null}
                        onReact={handleReact}
                        onEdit={() => setIsEditModalOpen(true)}
                        onDelete={() => setIsDeleteModalOpen(true)}
                        onCommentClick={() => {
                            const el = document.getElementById("comments");
                            if (el) el.scrollIntoView({ behavior: "smooth" });
                        }}
                    />

                    <CommentSection
                        postId={post.id}
                        eventOrganizerId={post.event?.organizerId}
                        comments={post.comments || []}
                        totalComments={post.totalComments ?? post.commentCount ?? 0}
                        targetCommentId={targetCommentId}
                        isAuthenticated={isAuthenticated}
                        onRefreshPost={refreshPost}
                        onRequireAuth={redirectToLogin}
                        onNotify={notify}
                    />
                </div>
            )}

            {post && (
                <>
                    <PostFormModal
                        isOpen={isEditModalOpen}
                        onClose={() => setIsEditModalOpen(false)}
                        onSuccess={handlePostUpdated}
                        editingPost={post}
                    />

                    <ConfirmModal
                        isOpen={isDeleteModalOpen}
                        onClose={() => !deleting && setIsDeleteModalOpen(false)}
                        onConfirm={onConfirmDelete}
                        variant="danger"
                        title="Xóa bài viết"
                        message={`Bạn có chắc chắn muốn xóa bài viết "${post.title}"?`}
                        description="Tất cả bình luận và cảm xúc liên quan cũng sẽ không còn hiển thị."
                        confirmText="Xóa bài viết"
                        cancelText="Hủy"
                        loading={deleting}
                    />
                </>
            )}
        </ForumPageShell>
    );
}

export default PostDetailPage;
