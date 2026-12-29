const prisma = require("../../config/prisma");
const { resolvePageSize } = require("../../shared/pageSize");
const { createAssertId } = require("../../utils/objectId");

const assertId = createAssertId(Error);

const notAdmin = {
    role: {
        roleName: {
            not: "ADMIN",
        },
    },
};

class AdminUserService {
    async getUserStats() {
        const [totalUsers, customerCount, orgranizerCount] =
            await Promise.all([
                prisma.user.count({
                    where: notAdmin,
                }),

                prisma.user.count({
                    where: {
                        role: {
                            roleName: "USER",
                        },
                    },
                }),

                prisma.user.count({
                    where: {
                        role: {
                            roleName: "ORGANIZER",
                        },
                    },
                }),
            ]);

        return {
            totalUsers,
            customerCount,
            orgranizerCount,
        };
    }

    // Lấy danh sách tài khoản, tìm kiếm, lọc vai trò và phân trang
    async getUsers({ page = 1, pageSize: requestedPageSize, keyword = "", role = "", status = "" } = {}) {        const currentPage = Math.max(1, Number(page) || 1);
        const pageSize = await resolvePageSize(requestedPageSize);
        const skip = (currentPage - 1) * pageSize;

        const searchKeyword =
            typeof keyword === "string" ? keyword.trim() : "";

        const conditions = [notAdmin];

        // Tìm kiếm theo email hoặc username
        if (searchKeyword) {
            conditions.push({
                OR: [
                    {
                        email: {
                            contains: searchKeyword,
                            mode: "insensitive",
                        },
                    },
                    {
                        username: {
                            contains: searchKeyword,
                            mode: "insensitive",
                        },
                    },
                ],
            });
        }

        // Lọc theo vai trò
        if (role && ["USER", "ORGANIZER"].includes(role)) {
            conditions.push({
                role: {
                    roleName: role,
                },
            });
        }

        // Lọc theo trạng thái tài khoản
        if (status && ["ACTIVE", "INACTIVE", "BANNED"].includes(status)) {
            conditions.push({ status });
        }

        const where = {
            AND: conditions,
        };

        const [users, totalUsers] = await Promise.all([
            prisma.user.findMany({
                where,
                skip,
                take: pageSize,
                orderBy: {
                    createdAt: "desc",
                },
                select: {
                    id: true,
                    email: true,
                    username: true,
                    roleId: true,
                    status: true,
                    isVerified: true,
                    createdAt: true,
                    role: {
                        select: {
                            roleName: true,
                        },
                    },
                    profile: {
                        select: {
                            fullName: true,
                            avatar: true,
                        },
                    },
                    organizerProfile: {
                        select: {
                            organizationName: true,
                            logo: true,
                        },
                    },
                },
            }),

            prisma.user.count({
                where,
            }),
        ]);

        return {
            users,
            pagination: {
                currentPage,
                pageSize,
                totalUsers,
                totalPages: Math.ceil(totalUsers / pageSize),
            },
        };
    }

    // Tra đúng một tài khoản theo email đã đăng ký (dùng khi admin phản hồi hỗ trợ).
    // Không loại ADMIN, không phụ thuộc trang/phân trang, so khớp không phân biệt hoa thường.
    async findUserByEmail(email) {
        const value = typeof email === "string" ? email.trim() : "";
        if (!value) return null;
        return prisma.user.findFirst({
            where: { email: { equals: value, mode: "insensitive" } },
            select: {
                id: true,
                email: true,
                username: true,
                role: { select: { roleName: true } },
                profile: { select: { fullName: true } },
            },
        });
    }

    // Lấy chi tiết tài khoản theo ID
    async getUserDetail({ userId }) {
        assertId(userId, "ID người dùng");
        const user = await prisma.user.findFirst({
            where: {
                id: userId,
                ...notAdmin,
            },
            select: {
                id: true,
                email: true,
                username: true,
                roleId: true,
                status: true,
                isVerified: true,
                createdAt: true,
                updatedAt: true,
                role: {
                    select: {
                        roleName: true,
                    },
                },
                profile: {
                    select: {
                        fullName: true,
                        avatar: true,
                    },
                },
                organizerProfile: {
                    select: {
                        organizationName: true,
                        logo: true,
                    },
                },
            },
        });

        if (!user) {
            const error = new Error("Không tìm thấy người dùng");
            error.statusCode = 404;
            throw error;
        }

        return user;
    }

    async updateUser({ userId, username, email, role, status }) {
        assertId(userId, "ID người dùng");
        const existingUser = await prisma.user.findFirst({
            where: {
                id: userId,
                ...notAdmin,
            },
        });

        if (!existingUser) {
            const error = new Error("Không tìm thấy người dùng");
            error.statusCode = 404;
            throw error;
        }

        const data = {};

        // Chỉ validate và cập nhật những field được gửi lên: admin có thể
        // chỉ đổi trạng thái (khoá/mở khoá) mà không cần nhập username/email.
        if (username !== undefined) {
            const normalizedUsername = username?.trim() || null;
            if (normalizedUsername === null) {
                const error = new Error("Tên tài khoản không được để trống");
                error.statusCode = 400;
                throw error;
            }
            data.username = normalizedUsername;
        }

        if (email !== undefined) {
            const normalizedEmail = email?.trim().toLowerCase() || "";
            if (!normalizedEmail) {
                const error = new Error("Email không được để trống");
                error.statusCode = 400;
                throw error;
            }
            data.email = normalizedEmail;
        }

        if (role !== undefined) {
            if (!["USER", "ORGANIZER"].includes(role)) {
                const error = new Error("Vai trò không hợp lệ");
                error.statusCode = 400;
                throw error;
            }

            const roleRecord = await prisma.role.findFirst({
                where: { roleName: role },
                select: { id: true },
            });

            if (!roleRecord) {
                const error = new Error("Vai trò không hợp lệ");
                error.statusCode = 404;
                throw error;
            }
            data.roleId = roleRecord.id;
        }

        if (status !== undefined) {
            if (!["ACTIVE", "INACTIVE", "BANNED"].includes(status)) {
                const error = new Error("Trạng thái không hợp lệ");
                error.statusCode = 400;
                throw error;
            }
            data.status = status;
        }

        if (Object.keys(data).length === 0) {
            const error = new Error("Không có thay đổi nào để cập nhật");
            error.statusCode = 400;
            throw error;
        }

        // Kiểm tra trùng chỉ khi thực sự đổi username hoặc email.
        if (data.username || data.email) {
            const orConditions = [];
            if (data.username) orConditions.push({ username: data.username });
            if (data.email) orConditions.push({ email: data.email });

            const duplicateUser = await prisma.user.findFirst({
                where: {
                    id: { not: userId },
                    OR: orConditions,
                },
                select: {
                    username: true,
                    email: true,
                },
            });

            if (duplicateUser) {
                const error = new Error(
                    data.username && duplicateUser.username === data.username
                        ? "Username đã tồn tại trên hệ thống"
                        : "Email đã tồn tại trên hệ thống"
                );
                error.statusCode = 409;
                throw error;
            }
        }

        return prisma.user.update({
            where: {
                id: userId,
            },
            data,
            select: {
                id: true,
                username: true,
                email: true,
                roleId: true,
                status: true,
                isVerified: true,
                createdAt: true,
                updatedAt: true,
                role: {
                    select: {
                        roleName: true,
                    },
                },
                profile: {
                    select: {
                        fullName: true,
                        avatar: true,
                    },
                },
                organizerProfile: {
                    select: {
                        organizationName: true,
                        logo: true,
                    },
                },
            },
        });
    }

    async deleteUser({ userId }) {
        assertId(userId, "ID người dùng");
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                role: { select: { roleName: true } },
            },
        });

        if (!user) {
            const error = new Error("Không tìm thấy người dùng");
            error.statusCode = 404;
            throw error;
        }

        if (user.role?.roleName === "ADMIN") {
            const error = new Error("Không thể xóa tài khoản quản trị viên");
            error.statusCode = 403;
            throw error;
        }

        const [
            tickets,
            orders,
            reservations,
            events,
            posts,
            comments,
            reactions,
            soldResales,
            boughtResales,
            organizerRequests,
        ] = await Promise.all([
            prisma.ticket.count({ where: { userId } }),
            prisma.order.count({ where: { userId } }),
            prisma.bookingReservation.count({ where: { userId } }),
            prisma.event.count({ where: { organizerId: userId } }),
            prisma.post.count({ where: { authorId: userId } }),
            prisma.comment.count({ where: { authorId: userId } }),
            prisma.reaction.count({ where: { userId } }),
            prisma.reSale.count({ where: { sellerId: userId } }),
            prisma.reSale.count({ where: { buyerId: userId } }),
            prisma.organizerRequest.count({ where: { userId } }),
        ]);

        if (
            tickets ||
            orders ||
            reservations ||
            events ||
            posts ||
            comments ||
            reactions ||
            soldResales ||
            boughtResales ||
            organizerRequests
        ) {
            const error = new Error(
                "Không thể xóa tài khoản đã có vé, đơn hàng, sự kiện hoặc dữ liệu liên quan. Hãy khóa tài khoản (BANNED) thay thế."
            );
            error.statusCode = 409;
            throw error;
        }

        return prisma.user.delete({
            where: {
                id: userId,
            },
        });
    }
}

module.exports = new AdminUserService();