import { formatFullDateTime } from "../../../forum/utils/forumHelpers";
import { TableStateRow } from "../../../../components/common/table/TableState";
import DataCardList, { DataCard } from "../../../../components/common/table/DataCardList";
import { ModerationActions, ModerationStatusBadge } from "./ModerationControls";

export default function PostModerationTable({
    posts = [],
    loading = false,
    startIndex = 0,
    onViewPost,
    onFilterCommentsByPost,
    onModeratePost,
}) {
    return (
        <>
            <DataCardList
                items={posts}
                loading={loading}
                loadingTitle="Đang tải danh sách bài viết..."
                emptyTitle="Không có bài viết nào"
                emptyDescription="Thử thay đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm."
                renderItem={(post) => (
                    <DataCard
                        title={
                            <span className="line-clamp-2 whitespace-pre-wrap wrap-break-word font-normal">
                                {post.excerpt || post.content || "—"}
                            </span>
                        }
                        badges={<ModerationStatusBadge status={post.status} />}
                        fields={[
                            {
                                key: "author",
                                label: "Tác giả",
                                value: post.author?.name || "Người dùng",
                            },
                            {
                                key: "reactions",
                                label: "Cảm xúc",
                                value: `${post.reactions?.total ?? 0}`,
                            },
                            {
                                key: "comments",
                                label: "Bình luận",
                                value: `${post.totalComments ?? post.commentCount ?? 0}${post.hiddenCommentCount > 0 ? ` (${post.hiddenCommentCount} ẩn)` : ""}`,
                            },
                        ]}
                        footer={formatFullDateTime(post.createdAt)}
                        actions={
                            <ModerationActions
                                status={post.status}
                                entityLabel="bài viết"
                                onView={() => onViewPost?.(post.id)}
                                onModerate={(nextStatus) =>
                                    onModeratePost?.(post, nextStatus)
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
                            <th className="px-3 py-4 sm:px-4">Nội dung bài viết</th>
                            <th className="hidden w-40 px-3 py-4 md:table-cell md:px-4">Tác giả</th>
                            <th className="hidden w-32 px-3 py-4 lg:table-cell lg:px-4">Tương tác</th>
                            <th className="hidden w-32 px-3 py-4 xl:table-cell xl:px-4">Ngày đăng</th>
                            <th className="w-28 px-3 py-4 sm:px-4">Trạng thái</th>
                            <th className="w-36 px-3 py-4 text-center">Thao tác</th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                        {loading ? (
                            <TableStateRow colSpan={7} state="loading" title="Đang tải danh sách bài viết..." />
                        ) : posts.length === 0 ? (
                            <TableStateRow
                                colSpan={7}
                                state="empty"
                                title="Không có bài viết nào"
                                description="Thử thay đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm."
                            />
                        ) : (
                            posts.map((post, index) => (
                                <tr key={post.id} className="hover:bg-gray-50/70">
                                    <td className="px-3 py-4 text-gray-500 sm:px-4">
                                        {startIndex + index + 1}
                                    </td>

                                    <td className="px-3 py-4 sm:px-4">
                                        <button
                                            type="button"
                                            onClick={() => onViewPost?.(post.id)}
                                            className="line-clamp-3 w-full cursor-pointer whitespace-pre-wrap wrap-break-word text-left text-sm text-gray-800 hover:text-blue-600"
                                        >
                                            {post.excerpt || post.content || "—"}
                                        </button>
                                    </td>

                                    <td className="hidden px-3 py-4 md:table-cell md:px-4">
                                        <p className="truncate font-medium text-gray-900">
                                            {post.author?.name || "Người dùng"}
                                        </p>
                                    </td>

                                    <td className="hidden px-3 py-4 lg:table-cell lg:px-4">
                                        <div className="flex flex-col gap-1 text-xs">
                                            <span className="text-gray-700">
                                                {post.reactions?.total ?? 0} cảm xúc
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => onFilterCommentsByPost?.(post)}
                                                className="inline-flex w-fit cursor-pointer items-center gap-1 text-blue-600 hover:underline"
                                            >
                                                <span>{post.totalComments ?? post.commentCount ?? 0} bình luận</span>
                                                {post.hiddenCommentCount > 0 && (
                                                    <span className="text-amber-700">
                                                        ({post.hiddenCommentCount} ẩn)
                                                    </span>
                                                )}
                                        </div>
                                    </td>

                                    <td className="hidden px-3 py-4 md:table-cell md:px-4">
                                        <p className="truncate font-medium text-gray-900">
                                            {post.author?.name || "Người dùng"}
                                        </p>
                                        <p className="mt-0.5 truncate text-xs text-gray-500">
                                            {post.author?.email || "—"}
                                        </p>
                                    </td>

                                    <td className="hidden px-3 py-4 lg:table-cell lg:px-4">
                                        <div className="flex flex-col gap-1 text-xs">
                                            <span className="inline-flex items-center gap-1 text-gray-700">
                                                <Heart
                                                    className="h-3.5 w-3.5 text-rose-500"
                                                    aria-hidden="true"
                                                />
                                                {post.reactions?.total ?? 0} cảm xúc
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => onFilterCommentsByPost?.(post)}
                                                className="inline-flex w-fit cursor-pointer items-center gap-1 text-blue-600 hover:underline"
                                            >
                                                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                                                <span>
                                                    {post.totalComments ?? post.commentCount ?? 0} bình luận
                                                </span>
                                                {post.hiddenCommentCount > 0 && (
                                                    <span className="text-amber-700">
                                                        ({post.hiddenCommentCount} ẩn)
                                                    </span>
                                                )}
                                            </button>
                                        </div>
                                    </td>

                                    <td className="px-3 py-4">
                                        <ModerationActions
                                            status={post.status}
                                            entityLabel="bài viết"
                                            onView={() => onViewPost?.(post.id)}
                                            onModerate={(nextStatus) =>
                                                onModeratePost?.(post, nextStatus)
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
