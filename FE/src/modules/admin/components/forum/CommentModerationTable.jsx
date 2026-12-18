import { CornerDownRight, MessageSquare } from "lucide-react";
import { formatFullDateTime } from "../../../forum/utils/forumHelpers";
import { TableStateRow } from "../../../../components/common/table/TableState";
import DataCardList, { DataCard } from "../../../../components/common/table/DataCardList";
import { ModerationActions, ModerationStatusBadge } from "./ModerationControls";

export default function CommentModerationTable({
    comments = [],
    loading = false,
    onViewPost,
    onModerateComment,
}) {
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
                                {comment.content}
                            </span>
                        }
                        subtitle={
                            comment.post ? (
                                <button
                                    type="button"
                                    onClick={() => onViewPost?.(comment.post.id)}
                                    className="max-w-full truncate text-left text-blue-600 hover:underline"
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
                            {
                                key: "email",
                                label: "Email",
                                value: comment.author?.email || "—",
                            },
                        ]}
                        footer={
                            <div className="space-y-1">
                                {comment.parentPreview && (
                                    <p className="flex items-center gap-1.5 truncate">
                                        <CornerDownRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                                        <span className="truncate">
                                            Trả lời <strong>{comment.parentPreview.authorName}</strong>:{" "}
                                            {comment.parentPreview.content}
                                        </span>
                                    </p>
                                )}
                                {comment.replyCount > 0 && (
                                    <p className="inline-flex items-center gap-1">
                                        <MessageSquare className="h-3 w-3" aria-hidden="true" />
                                        {comment.replyCount} phản hồi bên dưới
                                    </p>
                                )}
                                <p>{formatFullDateTime(comment.createdAt)}</p>
                            </div>
                        }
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

            <div className="hidden overflow-x-auto rounded-xl border border-gray-200 bg-white md:block">
            <table className="admin-table w-full table-fixed text-left text-sm text-gray-900">
                <thead className="text-xs">
                    <tr>
                        <th className="px-3 py-4 sm:px-4">Nội dung bình luận</th>
                        <th className="hidden w-40 px-3 py-4 md:table-cell md:px-4">Thuộc bài viết</th>
                        <th className="hidden w-40 px-3 py-4 lg:table-cell lg:px-4">Tác giả</th>
                        <th className="hidden w-32 px-3 py-4 xl:table-cell xl:px-4">Ngày tạo</th>
                        <th className="w-28 px-3 py-4 sm:px-4">Trạng thái</th>
                        <th className="w-28 px-2 py-4 text-center">Thao tác</th>
                    </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                    {loading ? (
                        <TableStateRow colSpan={6} state="loading" title="Đang tải danh sách bình luận..." />
                    ) : comments.length === 0 ? (
                        <TableStateRow
                            colSpan={6}
                            state="empty"
                            title="Không có bình luận nào"
                            description="Thử thay đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm."
                        />
                    ) : (
                        comments.map((comment) => (
                            <tr key={comment.id} className="hover:bg-gray-50/70">
                                <td className="px-3 py-4 sm:px-4">
                                    {comment.parentPreview && (
                                        <div className="mb-1.5 flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-[11px] text-slate-600">
                                            <CornerDownRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                                            <span className="truncate">
                                                Trả lời <strong>{comment.parentPreview.authorName}</strong>:{" "}
                                                {comment.parentPreview.content}
                                            </span>
                                        </div>
                                    )}

                                    <p className="line-clamp-3 whitespace-pre-wrap wrap-break-word text-sm text-gray-900">
                                        {comment.content}
                                    </p>

                                    {comment.replyCount > 0 && (
                                        <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-gray-500">
                                            <MessageSquare className="h-3 w-3" aria-hidden="true" />
                                            {comment.replyCount} phản hồi bên dưới
                                        </p>
                                    )}
                                </td>

                                <td className="hidden max-w-xs px-3 py-4 md:table-cell md:px-4">
                                    {comment.post ? (
                                        <button
                                            type="button"
                                            onClick={() => onViewPost?.(comment.post.id)}
                                            className="cursor-pointer text-left text-xs font-medium text-blue-600 hover:underline"
                                        >
                                            {comment.post.title}
                                        </button>
                                    ) : (
                                        <span className="text-xs text-gray-400">—</span>
                                    )}
                                </td>

                                <td className="hidden px-3 py-4 lg:table-cell lg:px-4">
                                    <p className="truncate font-medium text-gray-900">
                                        {comment.author?.name || "Người dùng"}
                                    </p>
                                    <p className="mt-0.5 truncate text-xs text-gray-500">
                                        {comment.author?.email || "—"}
                                    </p>
                                </td>

                                <td className="hidden whitespace-nowrap px-3 py-4 text-xs text-gray-500 xl:table-cell xl:px-4">
                                    {formatFullDateTime(comment.createdAt)}
                                </td>

                                <td className="px-3 py-4 sm:px-4">
                                    <ModerationStatusBadge status={comment.status} />
                                </td>

                                <td className="px-2 py-4">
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
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
            </div>
        </>
    );
}

