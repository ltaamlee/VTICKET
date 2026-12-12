import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Mail,
    Send,
    MailCheck,
    MailX,
    Clock,
    Search,
    X,
    ChevronRight,
    UserRound,
    Inbox,
} from "lucide-react";

import Pagination from "../../../components/common/Pagination";
import { Alert } from "../../../components/common/Arlet";
import { Badge } from "../../../components/common/badge/Badge";
import StatCard from "../../../components/common/stats/StatCard";
import TextEditor from "../../../components/common/editor/TextEditor";
import { getUsers } from "../services/userService";
import {
    getSupportStats,
    listSupportEmails,
    getSupportEmailDetail,
    sendSupportEmail,
} from "../services/supportService";

const STATUS_FILTERS = [
    { key: "", label: "Tất cả" },
    { key: "SENT", label: "Đã gửi" },
    { key: "FAILED", label: "Thất bại" },
];

function formatDateTime(value) {
    if (!value) return "—";
    return new Date(value).toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function MailStatusBadge({ status }) {
    const isSent = status === "SENT";
    return (
        <Badge
            tone={isSent ? "success" : "danger"}
            size="xs"
            icon={isSent ? MailCheck : MailX}
        >
            {isSent ? "Đã gửi" : "Thất bại"}
        </Badge>
    );
}

export default function SupportManagementPage() {
    // Thống kê + lịch sử
    const [stats, setStats] = useState(null);
    const [emails, setEmails] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState("");
    const [keyword, setKeyword] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [loadingList, setLoadingList] = useState(true);
    const [notice, setNotice] = useState(null);

    // Chi tiết email đang xem
    const [selectedId, setSelectedId] = useState(null);
    const [selectedEmail, setSelectedEmail] = useState(null);
    const [loadingDetail, setLoadingDetail] = useState(false);

    // Soạn email
    const [recipient, setRecipient] = useState(null);
    const [userKeyword, setUserKeyword] = useState("");
    const [userOptions, setUserOptions] = useState([]);
    const [searchingUsers, setSearchingUsers] = useState(false);
    const [subject, setSubject] = useState("");
    const [contentHtml, setContentHtml] = useState("");
    const [sending, setSending] = useState(false);

    const loadStats = useCallback(async () => {
        try {
            const res = await getSupportStats();
            setStats(res.data);
        } catch {
            setStats(null);
        }
    }, []);

    const loadEmails = useCallback(async () => {
        try {
            setLoadingList(true);
            const res = await listSupportEmails({ page, keyword, status });
            setEmails(res.data?.emails || []);
            setPagination(res.data?.pagination || null);
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Không thể tải lịch sử email hỗ trợ" });
            setEmails([]);
        } finally {
            setLoadingList(false);
        }
    }, [page, keyword, status]);

    useEffect(() => {
        loadStats();
    }, [loadStats]);

    useEffect(() => {
        loadEmails();
    }, [loadEmails]);

    // Tìm người nhận (debounce nhẹ bằng setTimeout)
    useEffect(() => {
        const term = userKeyword.trim();
        if (!term) {
            setUserOptions([]);
            return;
        }

        const timer = setTimeout(async () => {
            try {
                setSearchingUsers(true);
                const res = await getUsers({ page: 1, keyword: term });
                setUserOptions((res.data?.users || []).slice(0, 8));
            } catch {
                setUserOptions([]);
            } finally {
                setSearchingUsers(false);
            }
        }, 350);

        return () => clearTimeout(timer);
    }, [userKeyword]);

    const openDetail = async (id) => {
        setSelectedId(id);
        setSelectedEmail(null);
        try {
            setLoadingDetail(true);
            const res = await getSupportEmailDetail(id);
            setSelectedEmail(res.data);
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Không thể tải chi tiết email" });
            setSelectedId(null);
        } finally {
            setLoadingDetail(false);
        }
    };

    const resetCompose = () => {
        setRecipient(null);
        setUserKeyword("");
        setUserOptions([]);
        setSubject("");
        setContentHtml("");
    };

    const handleSend = async (e) => {
        e.preventDefault();

        if (!recipient) {
            setNotice({ variant: "warning", message: "Vui lòng chọn người nhận" });
            return;
        }
        if (!subject.trim()) {
            setNotice({ variant: "warning", message: "Vui lòng nhập tiêu đề email" });
            return;
        }
        if (!contentHtml.trim()) {
            setNotice({ variant: "warning", message: "Vui lòng nhập nội dung email" });
            return;
        }

        try {
            setSending(true);
            const res = await sendSupportEmail({
                recipientId: recipient.id,
                subject: subject.trim(),
                contentHtml,
            });
            setNotice({
                variant: "success",
                message: `Đã gửi email hỗ trợ tới ${res.data?.recipientEmail || recipient.email}`,
            });
            resetCompose();
            setSelectedId(null);
            setSelectedEmail(null);
            await Promise.all([loadEmails(), loadStats()]);
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Gửi email thất bại" });
            await Promise.all([loadEmails(), loadStats()]);
        } finally {
            setSending(false);
        }
    };

    const activeEmail = useMemo(
        () => (selectedId && selectedEmail ? selectedEmail : null),
        [selectedId, selectedEmail]
    );

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Hỗ trợ khách hàng</h1>
                <p className="mt-1 text-sm text-gray-500">
                    Tìm người dùng, soạn và gửi email hỗ trợ; xem lại lịch sử đã gửi.
                </p>
            </div>

            {notice && (
                <Alert variant={notice.variant} onClose={() => setNotice(null)}>
                    {notice.message}
                </Alert>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard icon={Mail} label="Tổng email hỗ trợ" value={stats?.total ?? 0} />
                <StatCard
                    icon={MailCheck}
                    label="Gửi thành công"
                    value={stats?.sent ?? 0}
                    iconBg="bg-emerald-600"
                />
                <StatCard
                    icon={MailX}
                    label="Gửi thất bại"
                    value={stats?.failed ?? 0}
                    iconBg="bg-red-600"
                />
                <StatCard
                    icon={Clock}
                    label="7 ngày gần nhất"
                    value={stats?.last7Days ?? 0}
                    iconBg="bg-amber-600"
                />
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                {/* Cột trái: lịch sử email */}
                <section className="flex min-h-[560px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                    <div className="space-y-3 border-b border-gray-100 p-4">
                        <div className="flex items-center justify-between">
                            <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                                <Inbox size={16} /> Hộp thư hỗ trợ
                            </h2>
                            <span className="text-xs text-gray-400">
                                {pagination?.total ?? 0} email
                            </span>
                        </div>

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                setKeyword(searchTerm.trim());
                                setPage(1);
                            }}
                            className="flex gap-2"
                        >
                            <div className="relative flex-1">
                                <Search
                                    size={16}
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Tìm theo email, tiêu đề..."
                                    className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                />
                            </div>
                            <button
                                type="submit"
                                className="rounded-lg bg-gray-900 px-3 py-2 text-sm font-medium text-white hover:bg-gray-800"
                            >
                                Tìm
                            </button>
                        </form>

                        <div className="flex flex-wrap gap-1.5">
                            {STATUS_FILTERS.map((item) => (
                                <button
                                    key={item.key || "all"}
                                    type="button"
                                    onClick={() => {
                                        setStatus(item.key);
                                        setPage(1);
                                    }}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                        status === item.key
                                            ? "bg-blue-600 text-white shadow-sm"
                                            : "text-gray-600 hover:bg-gray-100"
                                    }`}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex-1 divide-y divide-gray-100 overflow-y-auto">
                        {loadingList ? (
                            <div className="space-y-2 p-4">
                                {[0, 1, 2, 3].map((i) => (
                                    <div key={i} className="h-16 animate-pulse rounded-lg bg-gray-100" />
                                ))}
                            </div>
                        ) : emails.length === 0 ? (
                            <p className="px-4 py-16 text-center text-sm text-gray-500">
                                Chưa có email hỗ trợ nào.
                            </p>
                        ) : (
                            emails.map((email) => (
                                <button
                                    key={email.id}
                                    type="button"
                                    onClick={() => openDetail(email.id)}
                                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-gray-50 ${
                                        selectedId === email.id ? "bg-blue-50/70" : ""
                                    }`}
                                >
                                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                                        {(email.recipient?.profile?.fullName ||
                                            email.recipientEmail ||
                                            "?")
                                            .charAt(0)
                                            .toUpperCase()}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="truncate text-sm font-semibold text-gray-800">
                                                {email.recipient?.profile?.fullName ||
                                                    email.recipient?.username ||
                                                    email.recipientEmail}
                                            </p>
                                            <MailStatusBadge status={email.status} />
                                        </div>
                                        <p className="truncate text-xs font-medium text-gray-600">
                                            {email.subject}
                                        </p>
                                        <p className="mt-0.5 line-clamp-1 text-xs text-gray-400">
                                            {email.preview || "—"}
                                        </p>
                                        <p className="mt-1 text-[11px] text-gray-400">
                                            {formatDateTime(email.createdAt)}
                                        </p>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>

                    {pagination && pagination.totalPages > 1 && (
                        <Pagination
                            page={pagination.currentPage || 1}
                            totalPages={pagination.totalPages || 1}
                            onPageChange={setPage}
                        />
                    )}
                </section>

                {/* Cột phải: soạn email hoặc xem chi tiết */}
                <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                    {selectedId ? (
                        <div className="flex min-h-[560px] flex-col">
                            <div className="flex items-start justify-between gap-3 border-b border-gray-100 p-4">
                                <div className="min-w-0">
                                    <h2 className="truncate text-base font-semibold text-gray-900">
                                        {loadingDetail || !activeEmail
                                            ? "Đang tải..."
                                            : activeEmail.subject}
                                    </h2>
                                    {activeEmail && (
                                        <p className="mt-1 text-xs text-gray-500">
                                            Tới: {activeEmail.recipient?.profile?.fullName || activeEmail.recipient?.username || activeEmail.recipientEmail}{" "}
                                            &lt;{activeEmail.recipientEmail}&gt;
                                        </p>
                                    )}
                                    {activeEmail && (
                                        <div className="mt-1 flex items-center gap-2 text-[11px] text-gray-400">
                                            <span>{formatDateTime(activeEmail.createdAt)}</span>
                                            <MailStatusBadge status={activeEmail.status} />
                                        </div>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedId(null);
                                        setSelectedEmail(null);
                                    }}
                                    className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-50"
                                    aria-label="Đóng chi tiết"
                                >
                                    <X size={16} />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-5">
                                {loadingDetail ? (
                                    <div className="space-y-3">
                                        {[0, 1, 2].map((i) => (
                                            <div key={i} className="h-4 animate-pulse rounded bg-gray-100" />
                                        ))}
                                    </div>
                                ) : activeEmail ? (
                                    <>
                                        {activeEmail.status === "FAILED" && activeEmail.errorMessage && (
                                            <Alert variant="error" className="mb-4">
                                                Lỗi gửi: {activeEmail.errorMessage}
                                            </Alert>
                                        )}
                                        <div
                                            className="prose prose-sm max-w-none text-sm leading-relaxed text-gray-800"
                                            dangerouslySetInnerHTML={{ __html: activeEmail.contentHtml }}
                                        />
                                    </>
                                ) : null}
                            </div>
                        </div>
                    ) : (
                        <form onSubmit={handleSend} className="flex min-h-[560px] flex-col">
                            <div className="border-b border-gray-100 p-4">
                                <h2 className="flex items-center gap-2 text-base font-semibold text-gray-900">
                                    <Send size={16} /> Soạn email hỗ trợ
                                </h2>
                            </div>

                            <div className="flex-1 space-y-4 p-4">
                                {/* Người nhận */}
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                        Người nhận
                                    </label>

                                    {recipient ? (
                                        <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-3 py-2">
                                            <div className="flex min-w-0 items-center gap-2">
                                                <UserRound size={16} className="text-blue-600" />
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-medium text-gray-800">
                                                        {recipient.email}
                                                    </p>
                                                    <p className="truncate text-xs text-gray-500">
                                                        {[recipient.username, recipient.role?.roleName]
                                                            .filter(Boolean)
                                                            .join(" · ") || "Người dùng"}
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setRecipient(null);
                                                    setUserKeyword("");
                                                }}
                                                className="rounded p-1 text-gray-500 hover:bg-white"
                                                aria-label="Bỏ chọn người nhận"
                                            >
                                                <X size={15} />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="relative">
                                            <Search
                                                size={16}
                                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                            />
                                            <input
                                                type="text"
                                                value={userKeyword}
                                                onChange={(e) => setUserKeyword(e.target.value)}
                                                placeholder="Tìm người dùng theo email hoặc username..."
                                                className="w-full rounded-lg border border-gray-300 py-2.5 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                            />

                                            {(searchingUsers || userOptions.length > 0) && (
                                                <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
                                                    {searchingUsers && userOptions.length === 0 ? (
                                                        <p className="px-3 py-2 text-sm text-gray-500">
                                                            Đang tìm...
                                                        </p>
                                                    ) : (
                                                        userOptions.map((user) => (
                                                            <button
                                                                key={user.id}
                                                                type="button"
                                                                onClick={() => {
                                                                    setRecipient(user);
                                                                    setUserOptions([]);
                                                                    setUserKeyword("");
                                                                }}
                                                                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-gray-50"
                                                            >
                                                                <span className="min-w-0">
                                                                    <span className="block truncate font-medium text-gray-800">
                                                                        {user.email}
                                                                    </span>
                                                                    <span className="block truncate text-xs text-gray-500">
                                                                        {[user.username, user.role?.roleName]
                                                                            .filter(Boolean)
                                                                            .join(" · ")}
                                                                    </span>
                                                                </span>
                                                                <ChevronRight size={15} className="text-gray-400" />
                                                            </button>
                                                        ))
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Tiêu đề */}
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                        Tiêu đề
                                    </label>
                                    <input
                                        type="text"
                                        value={subject}
                                        onChange={(e) => setSubject(e.target.value)}
                                        maxLength={200}
                                        placeholder="VD: Phản hồi về sự cố thanh toán vé"
                                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    />
                                </div>

                                {/* Nội dung */}
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                        Nội dung
                                    </label>
                                    <TextEditor
                                        name="contentHtml"
                                        value={contentHtml}
                                        onChange={(e) => setContentHtml(e.target.value)}
                                        placeholder="Xin chào, chúng tôi đã kiểm tra vấn đề của bạn..."
                                        minHeight={180}
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-between border-t border-gray-100 p-4">
                                <button
                                    type="button"
                                    onClick={resetCompose}
                                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Xoá nội dung
                                </button>
                                <button
                                    type="submit"
                                    disabled={sending}
                                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                    <Send size={15} />
                                    {sending ? "Đang gửi..." : "Gửi email"}
                                </button>
                            </div>
                        </form>
                    )}
                </section>
            </div>
        </div>
    );
}
