const prisma = require("../../config/prisma");
const { resolvePageSize } = require("../../shared/pageSize");
const { matchesVietnameseKeyword } = require("../../shared/textSearch");
const ForumMapper = require("../../mappers/forum.mapper");
const {
    BadRequestException,
    UnauthorizedException,
    ForbiddenException,
    NotFoundException,
} = require("../../exceptions");

const {
    FORUM_REACTION_TYPES: VALID_REACTION_TYPES,
    TAGGABLE_EVENT_STATUSES,
} = require("../../shared/constants");

const MAX_TITLE_LENGTH = 200;
const MAX_CONTENT_LENGTH = 20000;
const MAX_COMMENT_LENGTH = 2000;
const POST_EDIT_WINDOW_MS = 3 * 60 * 60 * 1000;

const AUTHOR_SELECT = {
    id: true,
    username: true,
    profile: {
        select: {
            fullName: true,
            avatar: true,
        },
    },
    role: {
        select: {
            roleName: true,
        },
    },
};

const EVENT_TAG_SELECT = {
    id: true,
    name: true,
    slug: true,
    thumbnailUrl: true,
    startAt: true,
    location: true,
    status: true,
    organizerId: true,
};

const POST_SUMMARY_INCLUDE = {
    author: { select: AUTHOR_SELECT },
    event: { select: EVENT_TAG_SELECT },
    reactions: {
        select: {
            id: true,
            userId: true,
            type: true,
        },
    },
    comments: {
        where: { status: "VISIBLE" },
        select: { id: true, status: true },
    },
};

const POST_DETAIL_INCLUDE = {
    author: { select: AUTHOR_SELECT },
    event: { select: EVENT_TAG_SELECT },
    reactions: {
        select: {
            id: true,
            userId: true,
            type: true,
        },
    },
    comments: {
        orderBy: { createdAt: "asc" },
        include: {
            author: { select: AUTHOR_SELECT },
        },
    },
};

class ForumService {
    constructor(prismaClient = prisma, mapper = ForumMapper) {
        this.prisma = prismaClient;
        this.mapper = mapper;
    }

    isValidObjectId(id) {
        return typeof id === "string" && /^[0-9a-fA-F]{24}$/.test(id.trim());
    }

    stripHtml(value = "") {
        return String(value)
            .replace(/<[^>]+>/g, " ")
            .replace(/&nbsp;/gi, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    validateTitle(title) {
        if (typeof title !== "string" || !title.trim()) {
            throw new BadRequestException("Tiêu đề bài viết không được để trống");
        }
        const trimmed = title.trim();
        if (trimmed.length > MAX_TITLE_LENGTH) {
            throw new BadRequestException(
                `Tiêu đề bài viết không được vượt quá ${MAX_TITLE_LENGTH} ký tự`
            );
        }
        return trimmed;
    }

    validatePostContent(content) {
        if (typeof content !== "string" || !this.stripHtml(content)) {
            throw new BadRequestException("Nội dung bài viết không được để trống");
        }
        const trimmed = content.trim();
        if (trimmed.length > MAX_CONTENT_LENGTH) {
            throw new BadRequestException(
                `Nội dung bài viết không được vượt quá ${MAX_CONTENT_LENGTH} ký tự`
            );
        }
        return trimmed;
    }

    validateCommentContent(content, { allowEmpty = false } = {}) {
        const text = typeof content === "string" ? content.trim() : "";
        if (!text && !allowEmpty) {
            throw new BadRequestException("Nội dung bình luận không được để trống");
        }
        if (text.length > MAX_COMMENT_LENGTH) {
            throw new BadRequestException(
                `Nội dung bình luận không được vượt quá ${MAX_COMMENT_LENGTH} ký tự`
            );
        }
        return text;
    }

    async resolveValidEventId(eventId) {
        if (
            eventId === undefined ||
            eventId === null ||
            String(eventId).trim() === ""
        ) {
            return null;
        }

        const cleanId = String(eventId).trim();
        if (!this.isValidObjectId(cleanId)) {
            throw new BadRequestException("ID sự kiện gắn thẻ không hợp lệ");
        }

        const event = await this.prisma.event.findFirst({
            where: {
                id: cleanId,
                status: { in: TAGGABLE_EVENT_STATUSES },
            },
            select: { id: true },
        });

        if (!event) {
            throw new NotFoundException(
                "Không tìm thấy sự kiện hợp lệ để gắn vào bài viết"
            );
        }

        return event.id;
    }

    /**
     * Lấy danh sách sự kiện hợp lệ để gắn thẻ hoặc lọc trong Forum
     */
    async getTaggableEvents({ keyword = "", limit = 50 } = {}) {
        const take = Math.max(1, Math.min(100, parseInt(limit, 10) || 50));
        const cleanKeyword = typeof keyword === "string" ? keyword.trim() : "";

        const where = {
            status: { in: TAGGABLE_EVENT_STATUSES },
        };

        const events = await this.prisma.event.findMany({
            where,
            ...(cleanKeyword ? {} : { take }),
            orderBy: [{ startAt: "desc" }],
            select: EVENT_TAG_SELECT,
        });

        if (!cleanKeyword) {
            return events;
        }

        return events
            .filter((ev) => matchesVietnameseKeyword([ev.name], cleanKeyword))
            .slice(0, take);
    }

    /**
     * Lấy danh sách bài viết diễn đàn (tìm kiếm, lọc theo sự kiện / thảo luận chung, phân trang)
     */
    async getPosts(queryParams = {}, currentUserId = null) {
        const {
            page = 1,
            limit,
            pageSize,
            keyword = "",
            eventId = "",
            mine = false,
            liked = false,
            sortBy = "newest",
        } = queryParams;

        const currentPage = Math.max(1, parseInt(page, 10) || 1);
        const parsedLimit = await resolvePageSize(pageSize || limit);
        const skip = (currentPage - 1) * parsedLimit;

        const andConditions = [];
        const isMine = mine === true || mine === "true";
        const isLiked = liked === true || liked === "true";

        if (isMine) {
            if (!currentUserId) {
                throw new UnauthorizedException(
                    "Vui lòng đăng nhập để xem bài viết của bạn"
                );
            }
            andConditions.push({ authorId: currentUserId });
            andConditions.push({ status: { not: "DELETED" } });
        } else {
            andConditions.push({ status: "VISIBLE" });
        }

        if (isLiked) {
            if (!currentUserId) {
                throw new UnauthorizedException(
                    "Vui lòng đăng nhập để xem danh sách bài viết đã thích"
                );
            }
            andConditions.push({
                reactions: {
                    some: { userId: currentUserId },
                },
            });
        }

        const cleanKeyword =
            typeof keyword === "string" ? keyword.trim() : "";

        if (typeof eventId === "string" && eventId.trim()) {
            const cleanEventId = eventId.trim();
            if (cleanEventId === "general" || cleanEventId === "none") {
                andConditions.push({
                    OR: [{ eventId: null }, { eventId: { isSet: false } }],
                });
            } else {
                if (!this.isValidObjectId(cleanEventId)) {
                    throw new BadRequestException("ID sự kiện lọc không hợp lệ");
                }
                andConditions.push({ eventId: cleanEventId });
            }
        }

        const where =
            andConditions.length > 0 ? { AND: andConditions } : {};

        let orderBy = [{ createdAt: "desc" }];
        if (sortBy === "oldest") {
            orderBy = [{ createdAt: "asc" }];
        } else if (sortBy === "popular") {
            orderBy = [
                { reactions: { _count: "desc" } },
                { comments: { _count: "desc" } },
                { createdAt: "desc" },
            ];
        }

        let posts;
        let totalPosts;

        if (cleanKeyword) {
            const candidates = await this.prisma.post.findMany({
                where,
                orderBy,
                include: POST_SUMMARY_INCLUDE,
            });
            const filtered = candidates.filter((post) =>
                matchesVietnameseKeyword(
                    [
                        post.title,
                        post.content,
                        post.author?.username,
                        post.author?.profile?.fullName,
                        post.event?.name,
                    ],
                    cleanKeyword
                )
            );
            totalPosts = filtered.length;
            posts = filtered.slice(skip, skip + parsedLimit);
        } else {
            [posts, totalPosts] = await Promise.all([
                this.prisma.post.findMany({
                    where,
                    skip,
                    take: parsedLimit,
                    orderBy,
                    include: POST_SUMMARY_INCLUDE,
                }),
                this.prisma.post.count({ where }),
            ]);
        }

        const totalPages = Math.ceil(totalPosts / parsedLimit);
        const pagination = {
            currentPage,
            pageSize: parsedLimit,
            totalPosts,
            totalPages,
            hasNextPage: currentPage < totalPages,
            hasPrevPage: currentPage > 1,
        };

        return this.mapper.toPostListResponse(posts, pagination, currentUserId);
    }

    /**
     * Xem chi tiết 1 bài viết kèm cây bình luận lồng nhau
     */
    async getPostDetail(postId, currentUserId = null) {
        if (!this.isValidObjectId(postId)) {
            throw new BadRequestException("ID bài viết không hợp lệ");
        }

        const post = await this.prisma.post.findUnique({
            where: { id: postId },
            include: POST_DETAIL_INCLUDE,
        });

        if (!post || post.status === "DELETED") {
            throw new NotFoundException("Không tìm thấy bài viết");
        }

        if (post.status === "HIDDEN" && post.authorId !== currentUserId) {
            throw new NotFoundException(
                "Không tìm thấy bài viết hoặc bài viết đã bị ẩn"
            );
        }

        return this.mapper.toPostDetailResponse(post, currentUserId);
    }

    /**
     * Tạo bài viết mới (gắn tag sự kiện hoặc thảo luận chung)
     */
    validateMediaUrls(mediaUrls, maxCount = 4) {
        if (mediaUrls === undefined || mediaUrls === null) return [];
        if (!Array.isArray(mediaUrls)) {
            throw new BadRequestException("Danh sách ảnh không hợp lệ");
        }
        const cleaned = mediaUrls
            .filter((url) => typeof url === "string")
            .map((url) => url.trim())
            .filter(Boolean);
        if (cleaned.length > maxCount) {
            throw new BadRequestException(`Tối đa ${maxCount} ảnh`);
        }
        for (const url of cleaned) {
            if (!/^https?:\/\//i.test(url)) {
                throw new BadRequestException("Đường dẫn ảnh không hợp lệ");
            }
        }
        return cleaned;
    }

    validateGifUrl(gifUrl) {
        if (gifUrl === undefined || gifUrl === null || gifUrl === "") return null;
        if (typeof gifUrl !== "string" || !/^https?:\/\//i.test(gifUrl.trim())) {
            throw new BadRequestException("Đường dẫn GIF không hợp lệ");
        }
        return gifUrl.trim();
    }

    async createPost(userId, payload = {}) {
        if (!userId) {
            throw new UnauthorizedException("Vui lòng đăng nhập để đăng bài");
        }

        const title = this.validateTitle(payload.title);
        const content = this.validatePostContent(payload.content);
        const mediaUrls = this.validateMediaUrls(payload.mediaUrls, 4);
        const gifUrl = this.validateGifUrl(payload.gifUrl);
        const validEventId = await this.resolveValidEventId(payload.eventId);

        const created = await this.prisma.post.create({
            data: {
                authorId: userId,
                eventId: validEventId,
                title,
                content,
                mediaUrls,
                gifUrl,
                status: "VISIBLE",
            },
            include: POST_DETAIL_INCLUDE,
        });

        return this.mapper.toPostDetailResponse(created, userId);
    }

    /**
     * Cập nhật bài viết của chính mình
     */
    async updatePost(postId, userId, payload = {}) {
        if (!userId) {
            throw new UnauthorizedException("Vui lòng đăng nhập");
        }
        if (!this.isValidObjectId(postId)) {
            throw new BadRequestException("ID bài viết không hợp lệ");
        }

        const existingPost = await this.prisma.post.findUnique({
            where: { id: postId },
        });

        if (!existingPost || existingPost.status === "DELETED") {
            throw new NotFoundException("Không tìm thấy bài viết");
        }

        if (existingPost.authorId !== userId) {
            throw new ForbiddenException(
                "Bạn không có quyền chỉnh sửa bài viết này"
            );
        }

        if (existingPost.status === "HIDDEN") {
            throw new BadRequestException(
                "Bài viết đang bị ẩn bởi quản trị viên, không thể chỉnh sửa"
            );
        }

        const createdAtMs = new Date(existingPost.createdAt).getTime();
        if (Date.now() - createdAtMs > POST_EDIT_WINDOW_MS) {
            throw new BadRequestException(
                "Bài viết chỉ có thể chỉnh sửa trong vòng 3 giờ kể từ lúc đăng"
            );
        }

        const data = {};

        if (payload.title !== undefined) {
            data.title = this.validateTitle(payload.title);
        }

        if (payload.content !== undefined) {
            data.content = this.validatePostContent(payload.content);
        }

        if (payload.eventId !== undefined) {
            data.eventId = await this.resolveValidEventId(payload.eventId);
        }

        if (payload.mediaUrls !== undefined) {
            data.mediaUrls = this.validateMediaUrls(payload.mediaUrls, 4);
        }

        if (payload.gifUrl !== undefined) {
            data.gifUrl = this.validateGifUrl(payload.gifUrl);
        }

        if (Object.keys(data).length === 0) {
            throw new BadRequestException("Không có dữ liệu cần cập nhật");
        }

        const updated = await this.prisma.post.update({
            where: { id: postId },
            data,
            include: POST_DETAIL_INCLUDE,
        });

        return this.mapper.toPostDetailResponse(updated, userId);
    }

    /**
     * Xóa bài viết của chính mình (Soft Delete -> DELETED)
     */
    async deletePost(postId, userId) {
        if (!userId) {
            throw new UnauthorizedException("Vui lòng đăng nhập");
        }
        if (!this.isValidObjectId(postId)) {
            throw new BadRequestException("ID bài viết không hợp lệ");
        }

        const existingPost = await this.prisma.post.findUnique({
            where: { id: postId },
        });

        if (!existingPost || existingPost.status === "DELETED") {
            throw new NotFoundException("Không tìm thấy bài viết");
        }

        if (existingPost.authorId !== userId) {
            throw new ForbiddenException(
                "Bạn không có quyền xóa bài viết này"
            );
        }

        await this.prisma.post.update({
            where: { id: postId },
            data: { status: "DELETED" },
        });

        return { id: postId };
    }

    /**
     * Tạo bình luận mới hoặc trả lời bình luận cha (comment lồng nhau)
     */
    async createComment(postId, userId, payload = {}) {
        if (!userId) {
            throw new UnauthorizedException(
                "Vui lòng đăng nhập để bình luận"
            );
        }
        if (!this.isValidObjectId(postId)) {
            throw new BadRequestException("ID bài viết không hợp lệ");
        }

        const mediaUrls = this.validateMediaUrls(payload.mediaUrls, 1);
        const gifUrl = this.validateGifUrl(payload.gifUrl);
        const content = this.validateCommentContent(payload.content ?? "", {
            allowEmpty: mediaUrls.length > 0 || Boolean(gifUrl),
        });

        const post = await this.prisma.post.findUnique({
            where: { id: postId },
            select: { id: true, status: true },
        });

        if (!post || post.status !== "VISIBLE") {
            throw new NotFoundException(
                "Bài viết không tồn tại hoặc không thể bình luận"
            );
        }

        let validParentId = null;

        if (
            payload.parentId !== undefined &&
            payload.parentId !== null &&
            String(payload.parentId).trim() !== ""
        ) {
            const cleanParentId = String(payload.parentId).trim();
            if (!this.isValidObjectId(cleanParentId)) {
                throw new BadRequestException("ID bình luận cha không hợp lệ");
            }

            const parentComment = await this.prisma.comment.findUnique({
                where: { id: cleanParentId },
                select: { id: true, postId: true, status: true },
            });

            if (
                !parentComment ||
                parentComment.postId !== postId ||
                parentComment.status !== "VISIBLE"
            ) {
                throw new BadRequestException(
                    "Bình luận gốc không tồn tại hoặc không hợp lệ để trả lời"
                );
            }

            validParentId = parentComment.id;
        }

        const createdComment = await this.prisma.comment.create({
            data: {
                postId,
                authorId: userId,
                parentId: validParentId,
                content,
                mediaUrls,
                gifUrl,
                status: "VISIBLE",
            },
            include: {
                author: { select: AUTHOR_SELECT },
            },
        });

        return this.mapper.formatCommentNode(createdComment, userId, false);
    }

    /**
     * Chỉnh sửa bình luận của chính mình
     */
    async updateComment(commentId, userId, payload = {}) {
        if (!userId) {
            throw new UnauthorizedException("Vui lòng đăng nhập");
        }
        if (!this.isValidObjectId(commentId)) {
            throw new BadRequestException("ID bình luận không hợp lệ");
        }

        const mediaUrls = this.validateMediaUrls(payload.mediaUrls, 1);
        const gifUrl = this.validateGifUrl(payload.gifUrl);
        const content = this.validateCommentContent(payload.content ?? "", {
            allowEmpty: mediaUrls.length > 0 || Boolean(gifUrl),
        });

        const existingComment = await this.prisma.comment.findUnique({
            where: { id: commentId },
        });

        if (!existingComment || existingComment.status === "DELETED") {
            throw new NotFoundException("Không tìm thấy bình luận");
        }

        if (existingComment.authorId !== userId) {
            throw new ForbiddenException(
                "Bạn không có quyền chỉnh sửa bình luận này"
            );
        }

        if (existingComment.status === "HIDDEN") {
            throw new BadRequestException(
                "Bình luận đang bị ẩn bởi quản trị viên, không thể chỉnh sửa"
            );
        }

        const updateData = { content };
        if (payload.mediaUrls !== undefined) {
            updateData.mediaUrls = this.validateMediaUrls(payload.mediaUrls, 1);
        }
        if (payload.gifUrl !== undefined) {
            updateData.gifUrl = this.validateGifUrl(payload.gifUrl);
        }

        const updatedComment = await this.prisma.comment.update({
            where: { id: commentId },
            data: updateData,
            include: {
                author: { select: AUTHOR_SELECT },
            },
        });

        return this.mapper.formatCommentNode(updatedComment, userId, false);
    }

    /**
     * Xóa bình luận của chính mình (Soft Delete -> DELETED)
     */
    async deleteComment(commentId, userId) {
        if (!userId) {
            throw new UnauthorizedException("Vui lòng đăng nhập");
        }
        if (!this.isValidObjectId(commentId)) {
            throw new BadRequestException("ID bình luận không hợp lệ");
        }

        const existingComment = await this.prisma.comment.findUnique({
            where: { id: commentId },
        });

        if (!existingComment || existingComment.status === "DELETED") {
            throw new NotFoundException("Không tìm thấy bình luận");
        }

        if (existingComment.authorId !== userId) {
            throw new ForbiddenException(
                "Bạn không có quyền xóa bình luận này"
            );
        }

        await this.prisma.comment.update({
            where: { id: commentId },
            data: { status: "DELETED" },
        });

        return { id: commentId, postId: existingComment.postId };
    }

    /**
     * Thả / đổi / hủy reaction trên bài viết
     */
    async toggleReaction(postId, userId, payload = {}) {
        if (!userId) {
            throw new UnauthorizedException(
                "Vui lòng đăng nhập để tương tác bài viết"
            );
        }
        if (!this.isValidObjectId(postId)) {
            throw new BadRequestException("ID bài viết không hợp lệ");
        }

        const type =
            typeof payload.type === "string"
                ? payload.type.trim().toUpperCase()
                : "LIKE";

        if (!VALID_REACTION_TYPES.includes(type)) {
            throw new BadRequestException(
                `Loại cảm xúc không hợp lệ. Chấp nhận: ${VALID_REACTION_TYPES.join(", ")}`
            );
        }

        const post = await this.prisma.post.findUnique({
            where: { id: postId },
            select: { id: true, status: true },
        });

        if (!post || post.status !== "VISIBLE") {
            throw new NotFoundException(
                "Bài viết không tồn tại hoặc không thể tương tác"
            );
        }

        const existing = await this.prisma.reaction.findUnique({
            where: {
                postId_userId: {
                    postId,
                    userId,
                },
            },
        });

        let action = "ADDED";

        if (existing) {
            if (existing.type === type) {
                await this.prisma.reaction.delete({
                    where: { id: existing.id },
                });
                action = "REMOVED";
            } else {
                await this.prisma.reaction.update({
                    where: { id: existing.id },
                    data: { type },
                });
                action = "UPDATED";
            }
        } else {
            await this.prisma.reaction.create({
                data: {
                    postId,
                    userId,
                    type,
                },
            });
        }

        const updatedReactions = await this.prisma.reaction.findMany({
            where: { postId },
            select: { id: true, userId: true, type: true },
        });

        return {
            action,
            reactions: this.mapper.formatReactions(updatedReactions, userId),
        };
    }

    /**
     * Lấy danh sách hoạt động (tim / bình luận) trên các bài viết của chính user
     */
    async getMyActivity(userId, query = {}) {
        if (!userId) {
            throw new UnauthorizedException(
                "Vui lòng đăng nhập để xem hoạt động"
            );
        }

        const limit = Math.min(50, Math.max(1, Number(query.limit) || 30));

        const [reactions, comments] = await Promise.all([
            this.prisma.reaction.findMany({
                where: {
                    post: {
                        authorId: userId,
                        status: "VISIBLE",
                    },
                    userId: { not: userId },
                },
                orderBy: { createdAt: "desc" },
                take: limit,
                include: {
                    user: {
                        select: {
                            id: true,
                            username: true,
                            profile: { select: { fullName: true, avatar: true } },
                        },
                    },
                    post: {
                        select: {
                            id: true,
                            title: true,
                            content: true,
                        },
                    },
                },
            }),
            this.prisma.comment.findMany({
                where: {
                    authorId: { not: userId },
                    status: "VISIBLE",
                    post: {
                        status: "VISIBLE",
                    },
                    OR: [
                        {
                            post: {
                                authorId: userId,
                            },
                        },
                        {
                            parent: {
                                authorId: userId,
                                status: "VISIBLE",
                            },
                        },
                    ],
                },
                orderBy: { createdAt: "desc" },
                take: limit,
                include: {
                    author: {
                        select: {
                            id: true,
                            username: true,
                            profile: { select: { fullName: true, avatar: true } },
                        },
                    },
                    post: {
                        select: {
                            id: true,
                            title: true,
                            content: true,
                            authorId: true,
                        },
                    },
                    parent: {
                        select: {
                            id: true,
                            authorId: true,
                            content: true,
                        },
                    },
                },
            }),
        ]);

        const reactionItems = reactions.map((r) => ({
            id: `reaction-${r.id}`,
            activityType: "REACTION",
            reactionType: r.type,
            actor: {
                id: r.user?.id,
                name: r.user?.username || r.user?.profile?.fullName || "Thành viên",
                username: r.user?.username || null,
                avatar: r.user?.profile?.avatar || null,
            },
            post: r.post,
            commentId: null,
            commentContent: null,
            parentCommentContent: null,
            createdAt: r.createdAt,
        }));

        const commentItems = comments.map((c) => {
            const isReplyToMe = Boolean(c.parentId && c.parent?.authorId === userId);
            return {
                id: `comment-${c.id}`,
                activityType: isReplyToMe ? "COMMENT_REPLY" : "COMMENT",
                reactionType: null,
                actor: {
                    id: c.author?.id,
                    name: c.author?.username || c.author?.profile?.fullName || "Thành viên",
                    username: c.author?.username || null,
                    avatar: c.author?.profile?.avatar || null,
                },
                post: c.post,
                commentId: c.id,
                commentContent: c.content,
                parentCommentContent: isReplyToMe ? c.parent?.content || null : null,
                createdAt: c.createdAt,
            };
        });

        const items = [...reactionItems, ...commentItems]
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, limit);

        return { items };
    }

    async getHighlights() {
        const posts = await this.prisma.post.findMany({
            where: {
                status: "VISIBLE",
                eventId: { not: null },
                event: {
                    status: { in: TAGGABLE_EVENT_STATUSES },
                },
            },
            orderBy: { createdAt: "desc" },
            take: 300,
            select: {
                id: true,
                content: true,
                createdAt: true,
                event: {
                    select: EVENT_TAG_SELECT,
                },
            },
        });

        const eventMap = new Map();
        for (const post of posts) {
            if (!post.event) continue;
            const ev = post.event;
            if (!eventMap.has(ev.id)) {
                const plainText = this.stripHtml(post.content || "");
                const summary =
                    plainText.length > 90
                        ? `${plainText.slice(0, 87).trim()}...`
                        : plainText;
                eventMap.set(ev.id, {
                    event: ev,
                    postCount: 0,
                    summary,
                });
            }
            eventMap.get(ev.id).postCount += 1;
        }

        const aggregated = Array.from(eventMap.values());

        const trendingEvents = [...aggregated]
            .sort((a, b) => b.postCount - a.postCount)
            .slice(0, 4);

        const now = new Date();
        const upcomingEvents = [...aggregated]
            .filter((item) => item.event.startAt && new Date(item.event.startAt) >= now)
            .sort((a, b) => {
                if (b.postCount !== a.postCount) return b.postCount - a.postCount;
                return new Date(a.event.startAt) - new Date(b.event.startAt);
            })
            .slice(0, 3);

        return { trendingEvents, upcomingEvents };
    }
}

module.exports = new ForumService();

