import { useCallback, useEffect, useState } from "react";
import { useForumNotice } from "../../forum/hooks/useForumNotice";
import {
    getForumComments,
    getForumPostDetail,
    getForumPosts,
    getForumStats,
    updateForumCommentStatus,
    updateForumPostStatus,
} from "../services/forumService";

export function useAdminForumModeration() {
    const { notify } = useForumNotice();

    const [activeTab, setActiveTab] = useState("posts");
    const [page, setPage] = useState(1);
    const [keyword, setKeyword] = useState("");
    const [status, setStatus] = useState("");
    const [eventId, setEventId] = useState("");
    const [postIdFilter, setPostIdFilter] = useState(null);

    const [stats, setStats] = useState(null);
    const [statsLoading, setStatsLoading] = useState(true);

    const [posts, setPosts] = useState([]);
    const [comments, setComments] = useState([]);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        pageSize: null,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [confirmAction, setConfirmAction] = useState(null);
    const [processing, setProcessing] = useState(false);

    const [detailPostId, setDetailPostId] = useState(null);
    const [focusCommentId, setFocusCommentId] = useState(null);
    const [detailPost, setDetailPost] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState("");

    const refreshStats = useCallback(async () => {
        try {
            const res = await getForumStats();
            setStats(res.data || null);
        } catch {
            // Non-blocking stats refresh
        }
    }, []);

    useEffect(() => {
        let active = true;

        const run = async () => {
            try {
                setStatsLoading(true);
                const res = await getForumStats();
                if (active) {
                    setStats(res.data || null);
                }
            } catch {
                // Non-blocking stats load
            } finally {
                if (active) setStatsLoading(false);
            }
        };

        run();
        return () => {
            active = false;
        };
    }, []);

    const fetchListRequest = useCallback(() => {
        if (activeTab === "comments") {
            return getForumComments({
                page,
                keyword,
                status,
                postId: postIdFilter?.id || "",
            });
        }

        return getForumPosts({
            page,
            keyword,
            status,
            eventId,
        });
    }, [activeTab, page, keyword, status, eventId, postIdFilter]);

    const applyListResponse = useCallback(
        (data) => {
            const pg = data?.pagination || {};
            if (activeTab === "comments") {
                setComments(data?.comments || []);
                setPagination({
                    currentPage: pg.currentPage || page,
                    totalPages: pg.totalPages || 1,
                    totalItems: pg.totalComments ?? 0,
                    pageSize: pg.pageSize || null,
                });
            } else {
                setPosts(data?.posts || []);
                setPagination({
                    currentPage: pg.currentPage || page,
                    totalPages: pg.totalPages || 1,
                    totalItems: pg.totalPosts ?? 0,
                    pageSize: pg.pageSize || null,
                });
            }
        },
        [activeTab, page]
    );

    const refreshList = useCallback(
        async ({ silent = false } = {}) => {
            try {
                if (!silent) setLoading(true);
                setError("");
                const res = await fetchListRequest();
                applyListResponse(res.data);
            } catch (err) {
                setError(err.message || "Không thể tải dữ liệu diễn đàn.");
            } finally {
                if (!silent) setLoading(false);
            }
        },
        [fetchListRequest, applyListResponse]
    );

    useEffect(() => {
        let active = true;

        const run = async () => {
            try {
                setLoading(true);
                setError("");
                const res = await fetchListRequest();
                if (active) {
                    applyListResponse(res.data);
                }
            } catch (err) {
                if (active) {
                    setError(err.message || "Không thể tải dữ liệu diễn đàn.");
                }
            } finally {
                if (active) setLoading(false);
            }
        };

        run();
        return () => {
            active = false;
        };
    }, [fetchListRequest, applyListResponse]);

    const handleTabChange = useCallback((tabId) => {
        setActiveTab(tabId);
        setPage(1);
        setKeyword("");
        setStatus("");
        setPostIdFilter(null);
    }, []);

    const handlePageChange = useCallback((nextPage) => {
        setPage(nextPage);
    }, []);

    const handleKeywordSubmit = useCallback((nextKeyword) => {
        setPage(1);
        setKeyword(nextKeyword);
    }, []);

    const handleStatusChange = useCallback((nextStatus) => {
        setPage(1);
        setStatus(nextStatus);
    }, []);

    const handleEventIdChange = useCallback((nextEventId) => {
        setPage(1);
        setEventId(nextEventId);
    }, []);

    const handleClearPostFilter = useCallback(() => {
        setPage(1);
        setPostIdFilter(null);
    }, []);

    const handleResetFilters = useCallback(() => {
        setPage(1);
        setKeyword("");
        setStatus("");
        setEventId("");
        setPostIdFilter(null);
    }, []);

    const filterCommentsByPost = useCallback((post) => {
        if (!post?.id) return;
        setPage(1);
        setKeyword("");
        setStatus("");
        setPostIdFilter({ id: post.id, title: post.title });
        setActiveTab("comments");
    }, []);

    const loadPostDetail = useCallback(async (postId, { silent = false } = {}) => {
        if (!postId) return;
        try {
            if (!silent) {
                setDetailLoading(true);
                setDetailPost(null);
            }
            setDetailError("");
            const res = await getForumPostDetail(postId);
            setDetailPost(res.data || null);
        } catch (err) {
            setDetailError(err.message || "Không thể tải chi tiết bài viết.");
        } finally {
            if (!silent) setDetailLoading(false);
        }
    }, []);

    const openPostDetail = useCallback(
        (postId, commentId = null) => {
            setDetailPostId(postId);
            setFocusCommentId(commentId);
            loadPostDetail(postId);
        },
        [loadPostDetail]
    );

    const closePostDetail = useCallback(() => {
        setDetailPostId(null);
        setFocusCommentId(null);
        setDetailPost(null);
        setDetailError("");
    }, []);

    const requestModeration = useCallback((targetType, item, nextStatus) => {
        setConfirmAction({ targetType, item, nextStatus });
    }, []);

    const closeConfirmAction = useCallback(() => {
        if (!processing) {
            setConfirmAction(null);
        }
    }, [processing]);

    const executeModeration = useCallback(async () => {
        if (!confirmAction || processing) return;

        const { targetType, item, nextStatus } = confirmAction;
        try {
            setProcessing(true);
            if (targetType === "post") {
                await updateForumPostStatus(item.id, nextStatus);
                notify("Đã cập nhật trạng thái bài viết.", "success");
            } else {
                await updateForumCommentStatus(item.id, nextStatus);
                notify("Đã cập nhật trạng thái bình luận.", "success");
            }

            setConfirmAction(null);
            await Promise.all([
                refreshList({ silent: true }),
                refreshStats(),
                detailPostId ? loadPostDetail(detailPostId, { silent: true }) : null,
            ]);
        } catch (err) {
            notify(err.message || "Không thể cập nhật trạng thái.", "error");
        } finally {
            setProcessing(false);
        }
    }, [
        confirmAction,
        processing,
        notify,
        refreshList,
        refreshStats,
        detailPostId,
        loadPostDetail,
    ]);

    return {
        activeTab,
        handleTabChange,
        pagination,
        handlePageChange,
        keyword,
        status,
        eventId,
        postIdFilter,
        handleKeywordSubmit,
        handleStatusChange,
        handleEventIdChange,
        handleClearPostFilter,
        handleResetFilters,
        filterCommentsByPost,
        stats,
        statsLoading,
        posts,
        comments,
        loading,
        error,
        refreshList,
        detailPostId,
        focusCommentId,
        detailPost,
        detailLoading,
        detailError,
        openPostDetail,
        closePostDetail,
        confirmAction,
        processing,
        requestModeration,
        closeConfirmAction,
        executeModeration,
    };
}
