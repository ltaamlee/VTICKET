import { useState } from "react";
import { formatFullDateTime } from "../../../forum/utils/forumHelpers";
import { TableStateRow } from "../../../../components/common/table/TableState";
import DataCardList, { DataCard } from "../../../../components/common/table/DataCardList";
import ImagePreviewModal from "../../../../components/common/ImagePreviewModal";
import { ModerationActions, ModerationStatusBadge } from "./ModerationControls";

export default function CommentModerationTable({
    comments = [],
    loading = false,
    startIndex = 0,
    onViewPost,
    onModerateComment,
}) {
    const [previewImage, setPreviewImage] = useState(null);

    return (
        <>
            <DataCardList
                items={comments}
                loading={loading}
                loadingTitle="Đang tải danh sách bình luận..."
                emptyTitle="Không có bình luận nào"
                emptyDescription="Thử thay đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm."
                renderItem={(comment) => (
                    <DataCard
                        title={
                            <span className="line-clamp-2 whitespace-pre-wrap wrap-break-word font-medium">
                                {comment.content?.trim()
                                    ? comment.content
                                    : comment.gifUrl
                                        ? "[GIF]"
                                        : comment.mediaUrls?.length > 0
                                            ? `[${comment.mediaUrls.length} hình ảnh]`
                                            : "—"}
                            </span>
                        }
                        subtitle={
                            comment.post ? (
                                <button
                                    type="button"
                                    onClick={() => onViewPost?.(comment.post.id)}
                                    className="max-w-full truncate text-left text-gray-600 hover:text-gray-900 hover:underline"
                                >
                                    {comment.post.title}
                                </button>
                            ) : (
                                "—"
                            )
                        }
                        badges={<ModerationStatusBadge status={comment.status} />}
                        fields={[
                            {
                                key: "author",
                                label: "Tác giả",
                                value: comment.author?.name || "Người dùng",
                            },
                        ]}
                        footer={formatFullDateTime(comment.createdAt)}
                        actions={
                            <ModerationActions
                                status={comment.status}
                                entityLabel="bình luận"
                                onView={
                                    comment.post?.id
                                        ? () => onViewPost?.(comment.post.id)
                                        : undefined
                                }
                                onModerate={(nextStatus) =>
                                    onModerateComment?.(comment, nextStatus)
                                }
                            />
                        }
                    />
                )}
            />

            <div className="hidden overflow-x-auto md:block">
                <table className="admin-table w-full table-fixed text-left text-sm text-gray-900">
                    <thead className="text-xs">
                        <tr>
                            <th className="w-12 px-3 py-4 sm:px-4">STT</th>
                            <th className="hidden w-52 px-3 py-4 md:table-cell md:px-4">Thuộc bài viết</th>
                            <th className="px-3 py-4 sm:px-4">Nội dung bình luận</th>
                            <th className="hidden w-40 px-3 py-4 lg:table-cell lg:px-4">Tác giả</th>
                            <th className="hidden w-32 px-3 py-4 xl:table-cell xl:px-4">Ngày tạo</th>
                            <th className="w-28 px-3 py-4 sm:px-4">Trạng thái</th>
                            <th className="w-36 px-3 py-4 text-center">Thao tác</th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                        {loading ? (
                            <TableStateRow colSpan={7} state="loading" title="Đang tải danh sách bình luận..." />
                        ) : comments.length === 0 ? (
                            <TableStateRow
                                colSpan={7}
                                state="empty"
                                title="Không có bình luận nào"
                                description="Thử thay đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm."
                            />
                        ) : (
                            comments.map((comment, index) => (
                                <tr key={comment.id} className="hover:bg-gray-50/70">
                                    <td className="px-3 py-4 text-gray-500 sm:px-4">
                                        {startIndex + index + 1}
                                    </td>

                                    <td className="hidden max-w-xs px-3 py-4 md:table-cell md:px-4">
                                        {comment.post ? (
                                            <button
                                                type="button"
                                                title={comment.post.title}
                                                onClick={() => onViewPost?.(comment.post.id)}
                                                className="block w-full cursor-pointer truncate text-left text-sm text-gray-700 hover:text-gray-900 hover:underline"
                                            >
                                                {comment.post.title}
                                            </button>
                                        ) : (
                                            <span className="text-sm text-gray-400">—</span>
                                        )}
                                    </td>

                                    <td className="px-3 py-4 sm:px-4">
                                        {comment.content?.trim() && (
                                            <p className="line-clamp-2 whitespace-pre-wrap wrap-break-word text-sm text-gray-900">
                                                {comment.content}
                                            </p>
                                        )}

                                        {(comment.mediaUrls?.length > 0 || comment.gifUrl) && (
                                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                                {comment.mediaUrls?.slice(0, 3).map((url, idx) => (
                                                    <button
                                                        key={`${url}-${idx}`}
                                                        type="button"
                                                        onClick={() =>
                                                            setPreviewImage({
                                                                url,
                                                                title: "Xem ảnh bình luận",
                                                            })
                                                        }
                                                        aria-label="Phóng to ảnh bình luận"
                                                        className="cursor-zoom-in overflow-hidden rounded-lg border border-gray-200 transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                                    >
                                                        <img
                                                            src={url}
                                                            alt="Ảnh bình luận"
                                                            className="h-12 w-12 object-cover"
                                                        />
                                                    </button>
                                                ))}
                                                {comment.mediaUrls?.length > 3 && (
                                                    <span className="inline-flex h-12 items-center rounded-lg border border-gray-200 bg-gray-50 px-2 text-xs font-medium text-gray-600">
                                                        +{comment.mediaUrls.length - 3}
                                                    </span>
                                                )}
                                                {comment.gifUrl && (
                                                    <div className="relative overflow-hidden rounded-lg border border-gray-200">
                                                        <img
                                                            src={comment.gifUrl}
                                                            alt="GIF"
                                                            className="h-12 w-16 object-cover"
                                                        />
                                                        <span className="absolute right-1 bottom-1 rounded bg-black/70 px-1 text-[9px] font-bold text-white">
                                                            GIF
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </td>

                                    <td className="hidden px-3 py-4 lg:table-cell lg:px-4">
                                        <p className="truncate font-medium text-gray-900">
                                            {comment.author?.name || "Người dùng"}
                                        </p>
                                    </td>

                                    <td className="hidden whitespace-nowrap px-3 py-4 text-xs text-gray-500 xl:table-cell xl:px-4">
                                        {formatFullDateTime(comment.createdAt)}
                                    </td>

                                    <td className="px-3 py-4 sm:px-4">
                                        <ModerationStatusBadge status={comment.status} />
                                    </td>

                                    <td className="px-3 py-4">
                                        <ModerationActions
                                            status={comment.status}
                                            entityLabel="bình luận"
                                            onView={
                                                comment.post?.id
                                                    ? () => onViewPost?.(comment.post.id, comment.id)
                                                    : undefined
                                            }
                                            onModerate={(nextStatus) =>
                                                onModerateComment?.(comment, nextStatus)
                                            }
                                        />
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <ImagePreviewModal
                src={previewImage}
                onClose={() => setPreviewImage(null)}
            />
        </>
    );
}
