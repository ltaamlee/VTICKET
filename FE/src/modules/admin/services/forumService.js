import { apiRequest } from "../../../services/api";
import { buildQuery } from "../../../utils/query";

export function getForumStats() {
    return apiRequest("/admin/forum/stats", {
        method: "GET",
    });
}

export function getForumPosts({
    page = 1,
    pageSize,
    limit,
    keyword = "",
    status = "",
    eventId = "",
} = {}) {
    const query = buildQuery({
        page,
        pageSize: pageSize ?? limit,
        keyword: keyword.trim(),
        status,
        eventId,
    });

    return apiRequest(`/admin/forum/posts${query}`, {
        method: "GET",
    });
}

export function getForumPostDetail(postId) {
    return apiRequest(`/admin/forum/posts/${postId}`, {
        method: "GET",
    });
}

export function updateForumPostStatus(postId, status) {
    return apiRequest(`/admin/forum/posts/${postId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
    });
}

export function getForumComments({
    page = 1,
    pageSize,
    limit,
    keyword = "",
    status = "",
    postId = "",
} = {}) {
    const query = buildQuery({
        page,
        pageSize: pageSize ?? limit,
        keyword: keyword.trim(),
        status,
        postId,
    });

    return apiRequest(`/admin/forum/comments${query}`, {
        method: "GET",
    });
}

export function updateForumCommentStatus(commentId, status) {
    return apiRequest(`/admin/forum/comments/${commentId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
    });
}

