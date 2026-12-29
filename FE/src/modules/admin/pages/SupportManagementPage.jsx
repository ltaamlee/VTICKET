import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Inbox,
    Mail,
    MailOpen,
    Send,
    Trash2,
    RotateCcw,
    Search,
    X,
    Reply,
    ChevronLeft,
    Star,
} from "lucide-react";

import Pagination from "../../../components/common/Pagination";
import { Alert } from "../../../components/common/Arlet";
import { Badge } from "../../../components/common/badge/Badge";
import TextEditor from "../../../components/common/editor/TextEditor";
import PageHeader from "../../../components/common/PageHeader";
import { usePendingCounts } from "../../../contexts/PendingCountsContext";
import {
    getSupportStats,
    listSupportTickets,
    getSupportTicketDetail,
    markSupportTicketRead,
    setSupportTicketStarred,
    deleteSupportTicket,
    restoreSupportTicket,
    replySupportTicket,
} from "../services/supportService";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";

const FOLDERS = [
    { key: "INBOX", label: "Tất cả yêu cầu", icon: Inbox },
    { key: "UNREAD", label: "Chưa đọc", icon: Mail },
    { key: "STARRED", label: "Quan trọng", icon: Star },
    { key: "SENT", label: "Đã gửi", icon: Send },
    { key: "TRASH", label: "Đã xóa", icon: Trash2 },
];

const STATUS_META = {
    OPEN: { label: "Chưa xử lý", tone: "warning" },
    IN_PROGRESS: { label: "Chưa xử lý", tone: "warning" },
    RESOLVED: { label: "Đã gửi", tone: "success" },
    CLOSED: { label: "Đã gửi", tone: "success" },
};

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

function formatRelative(value) {
    if (!value) return "—";
    const diff = Date.now() - new Date(value).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "Vừa xong";
    if (minutes < 60) return `${minutes} phút trước`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} giờ trước`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} ngày trước`;
    return formatDateTime(value);
}

function categoryOf(ticket) {
    if (ticket.event?.name) return ticket.event.name;
    const s = String(ticket.subject || "").toLowerCase();
    if (s.includes("vé qr") || s.includes("email vé")) return "Vé QR";
    if (s.includes("thanh toán") || s.includes("sepay") || s.includes("đơn hàng")) return "Thanh toán";
    if (s.includes("tài khoản") || s.includes("đăng nhập")) return "Tài khoản";
    if (s.includes("sự kiện")) return "Sự kiện";
    return "Khác";
}

// Đánh dấu Gmail
function StarButton({ starred, onToggle, size = 16 }) {
    return (
        <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onToggle?.(); }}
            title={starred ? "Bỏ đánh dấu quan trọng" : "Đánh dấu quan trọng"}
            aria-label={starred ? "Bỏ đánh dấu quan trọng" : "Đánh dấu quan trọng"}
            aria-pressed={!!starred}
            className="shrink-0 rounded p-1 transition hover:bg-gray-100"
        >
            <Star
                size={size}
                className={starred ? "fill-amber-400 text-amber-400" : "text-gray-300"}
            />
        </button>
    );
}

function StatusBadge({ status }) {
    const meta = STATUS_META[status] || STATUS_META.OPEN;
    return (
        <Badge tone={meta.tone} size="xs">
            {meta.label}
        </Badge>
    );
}


export default function SupportManagementPage() {
    const pageSize = useDefaultPageSize();
    const { refreshPendingCounts } = usePendingCounts();
    const [stats, setStats] = useState(null);
    const [notice, setNotice] = useState(null);

    const [folder, setFolder] = useState("INBOX");
    const [tickets, setTickets] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [page, setPage] = useState(1);
    const [keyword, setKeyword] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);
    const [listError, setListError] = useState("");

    const [selectedId, setSelectedId] = useState(null);
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [loadingDetail, setLoadingDetail] = useState(false);
    const [detailError, setDetailError] = useState("");

    const [replySubject, setReplySubject] = useState("");
    const [replyContent, setReplyContent] = useState("");
    const [sending, setSending] = useState(false);
    const [acting, setActing] = useState(false);

    const loadStats = useCallback(async () => {
        try {
            const res = await getSupportStats();
            setStats(res.data);
        } catch {
            setStats(null);
        }
    }, []);

    const loadTickets = useCallback(async () => {
        try {
            setLoading(true);
            setListError("");
            const res = await listSupportTickets({ page, pageSize, keyword, folder });
            setTickets(res.data?.tickets || []);
            setPagination(res.data?.pagination || null);
        } catch (err) {
            setListError(err.message || "Không thể tải danh sách yêu cầu hỗ trợ");
            setTickets([]);
        } finally {
            setLoading(false);
        }
    }, [page, pageSize, keyword, folder]);

    useEffect(() => {
        loadStats();
    }, [loadStats]);

    useEffect(() => {
        loadTickets();
    }, [loadTickets]);

    const folderCounts = useMemo(
        () => ({
            INBOX: stats?.tickets?.total ?? 0,
            UNREAD: stats?.tickets?.unread ?? 0,
            STARRED: stats?.tickets?.starred ?? 0,
            SENT: stats?.tickets?.sent ?? 0,
            TRASH: stats?.tickets?.trashed ?? 0,
        }),
        [stats]
    );

    const syncAfterChange = useCallback(async () => {
        await Promise.all([loadTickets(), loadStats(), refreshPendingCounts()]);
    }, [loadTickets, loadStats, refreshPendingCounts]);

    const openTicket = async (id) => {
        setSelectedId(id);
        setSelectedTicket(null);
        setDetailError("");
        setReplySubject("");
        setReplyContent("");
        try {
            setLoadingDetail(true);
            const res = await getSupportTicketDetail(id);
            setSelectedTicket(res.data);
            setReplySubject(res.data?.subject ? `Re: ${res.data.subject}` : "");
            // Mở thư = đã đọc (server lưu readAt, đổi màu như Gmail).
            if (!res.data?.readAt && !res.data?.deletedAt) {
                const readAt = new Date().toISOString();
                setTickets((prev) =>
                    prev.map((t) => (t.id === id ? { ...t, readAt } : t))
                );
                try {
                    await markSupportTicketRead(id);
                    loadStats();
                    refreshPendingCounts();
                } catch {
                    /* không chặn việc xem */
                }
            }
        } catch (err) {
            setDetailError(err.message || "Không thể tải chi tiết yêu cầu");
        } finally {
            setLoadingDetail(false);
        }
    };

    const closeDetail = () => {
        setSelectedId(null);
        setSelectedTicket(null);
        setReplySubject("");
        setReplyContent("");
    };

    const toggleStarred = async (ticket, nextStarred) => {
        if (!ticket) return;
        const prevStarred = !!ticket.isStarred;
        const apply = (val) => {
            setTickets((prev) =>
                folder === "STARRED" && !val
                    ? prev.filter((t) => t.id !== ticket.id)
                    : prev.map((t) => (t.id === ticket.id ? { ...t, isStarred: val } : t))
            );
            setSelectedTicket((prev) => (prev && prev.id === ticket.id ? { ...prev, isStarred: val } : prev));
        };
        apply(nextStarred);
        try {
            const res = await setSupportTicketStarred(ticket.id, nextStarred);
            if (res?.data) {
                setSelectedTicket((prev) => (prev && prev.id === ticket.id ? { ...prev, ...res.data } : prev));
                setTickets((prev) => prev.map((t) => (t.id === ticket.id ? { ...t, ...res.data } : t)));
            }
            loadStats();
        } catch (err) {
            apply(prevStarred);
            setNotice({ variant: "error", message: err.message || "Không thể cập nhật đánh dấu quan trọng" });
        }
    };

    const handleSendReply = async (e) => {
        e.preventDefault();
        if (!selectedTicket) return;
        if (!replySubject.trim()) {
            setNotice({ variant: "warning", message: "Vui lòng nhập tiêu đề phản hồi" });
            return;
        }
        const text = replyContent.replace(/<[^>]+>/g, "").trim();
        if (!text) {
            setNotice({ variant: "warning", message: "Vui lòng nhập nội dung phản hồi" });
            return;
        }
        try {
            setSending(true);
            const res = await replySupportTicket(selectedTicket.id, {
                subject: replySubject.trim(),
                contentHtml: replyContent,
            });
            setSelectedTicket((prev) =>
                prev ? { ...prev, status: res.data?.ticket?.status || "RESOLVED", replies: [...(prev.replies || []), res.data?.reply].filter(Boolean) } : prev
            );
            setReplyContent("");
            setNotice({ variant: "success", message: `Đã phản hồi tới ${selectedTicket.email}` });
            await syncAfterChange();
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Gửi phản hồi thất bại" });
            try {
                const res = await getSupportTicketDetail(selectedTicket.id);
                setSelectedTicket(res.data);
            } catch { /* bỏ qua */ }
            await syncAfterChange();
        } finally {
            setSending(false);
        }
    };

    const handleDelete = async () => {
        if (!selectedTicket) return;
        try {
            setActing(true);
            await deleteSupportTicket(selectedTicket.id);
            setNotice({ variant: "success", message: "Đã chuyển yêu cầu vào thùng rác" });
            closeDetail();
            await syncAfterChange();
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Không thể xóa yêu cầu" });
        } finally {
            setActing(false);
        }
    };

    const handleRestore = async () => {
        if (!selectedTicket) return;
        try {
            setActing(true);
            const res = await restoreSupportTicket(selectedTicket.id);
            setSelectedTicket((prev) => (prev ? { ...prev, ...res.data } : prev));
            setNotice({ variant: "success", message: "Đã khôi phục yêu cầu" });
            await syncAfterChange();
        } catch (err) {
            setNotice({ variant: "error", message: err.message || "Không thể khôi phục" });
        } finally {
            setActing(false);
        }
    };

    const conversation = useMemo(() => {
        if (!selectedTicket) return [];
        const first = {
            id: `ticket-${selectedTicket.id}`,
            fromUser: true,
            senderName: selectedTicket.name,
            senderEmail: selectedTicket.email,
            createdAt: selectedTicket.createdAt,
            contentHtml: `<p>${String(selectedTicket.message || "").replace(/\n/g, "<br/>")}</p>`,
            status: null,
        };
        const replies = (selectedTicket.replies || []).map((r) => ({
            ...r,
            fromUser: false,
            senderName: r.sender?.username ? `Bộ phận hỗ trợ ${r.sender.username}` : "Bộ phận hỗ trợ VTicket",
            senderEmail: r.sender?.email,
            contentHtml: r.contentHtml,
        }));
        return [first, ...replies];
    }, [selectedTicket]);

    const isTrash = folder === "TRASH";

    return (
        <div className="space-y-4">
            <PageHeader
                title="Hỗ trợ khách hàng"
                description="Tiếp nhận, phản hồi và quản lý các yêu cầu hỗ trợ từ người dùng và Ban tổ chức."
                actions={
                    <div className="relative w-full max-w-sm">
                        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    setKeyword(searchTerm.trim());
                                    setPage(1);
                                }
                            }}
                            placeholder="Tìm theo tên, email, mã yêu cầu, tiêu đề..."
                            className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-8 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => { setSearchTerm(""); setKeyword(""); setPage(1); }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-gray-400 hover:text-gray-600"
                                aria-label="Xóa tìm kiếm"
                            >
                                <X size={14} />
                            </button>
                        )}
                    </div>
                }
            />

            {notice && (
                <Alert variant={notice.variant} onClose={() => setNotice(null)}>
                    {notice.message}
                </Alert>
            )}

            <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm lg:h-[calc(100vh-220px)] lg:min-h-[560px] lg:grid-cols-[200px_minmax(300px,4fr)_minmax(0,6fr)]">
                {/* ===== Sidebar folder ===== */}
                <aside className="border-b border-gray-200 p-3 lg:border-b-0 lg:border-r">
                    <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
                        {FOLDERS.map((item) => {
                            const Icon = item.icon;
                            const active = folder === item.key;
                            const count = folderCounts[item.key] ?? 0;
                            return (
                                <button
                                    key={item.key}
                                    type="button"
                                    onClick={() => { setFolder(item.key); setPage(1); closeDetail(); }}
                                    className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm transition lg:w-full ${active
                                        ? "bg-blue-600 font-semibold text-white"
                                        : "text-gray-700 hover:bg-gray-100"
                                        }`}
                                >
                                    <Icon size={16} className="shrink-0" />
                                    <span className="truncate">{item.label}</span>
                                    {count > 0 && (
                                        <span
                                            className={`ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold ${active ? "bg-white/25 text-white" : item.key === "UNREAD" ? "bg-rose-600 text-white" : "bg-gray-200 text-gray-700"
                                                }`}
                                        >
                                            {count > 99 ? "99+" : count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </nav>
                </aside>

                {/* ===== Danh sách ===== */}
                <section className={`min-h-0 flex-col lg:flex lg:border-r lg:border-gray-200 ${selectedId ? "hidden" : "flex"}`}>
                    <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2.5">
                        <h2 className="text-sm font-semibold text-gray-800">
                            {FOLDERS.find((f) => f.key === folder)?.label}
                        </h2>
                    </div>

                    <div className="min-h-0 flex-1 divide-y divide-gray-100 overflow-y-auto">
                        {loading ? (
                            <div className="space-y-2 p-4">
                                {[0, 1, 2, 3, 4].map((i) => (
                                    <div key={i} className="h-16 animate-pulse rounded-lg bg-gray-100" />
                                ))}
                            </div>
                        ) : listError ? (
                            <div className="p-4">
                                <Alert variant="error">{listError}</Alert>
                                <button
                                    type="button"
                                    onClick={loadTickets}
                                    className="mt-3 rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Thử lại
                                </button>
                            </div>
                        ) : tickets.length === 0 ? (
                            <div className="flex flex-col items-center gap-2 px-4 py-16 text-center">
                                <Inbox size={36} className="text-gray-300" />
                                <p className="text-sm font-medium text-gray-600">
                                    {keyword ? "Không tìm thấy yêu cầu phù hợp" : "Chưa có yêu cầu nào ở mục này"}
                                </p>
                                <p className="max-w-xs text-xs text-gray-400">
                                    {keyword ? "Thử từ khóa khác hoặc xóa bộ lọc tìm kiếm." : "Yêu cầu từ form CSKH/chatbot sẽ xuất hiện tại đây."}
                                </p>
                            </div>
                        ) : (
                            tickets.map((ticket) => {
                                const isUnread = !ticket.readAt && !ticket.deletedAt;
                                const selected = selectedId === ticket.id;
                                return (
                                    <div
                                        key={ticket.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => openTicket(ticket.id)}
                                        onKeyDown={(e) => { if (e.key === "Enter") openTicket(ticket.id); }}
                                        className={`flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition ${selected
                                            ? "bg-blue-50"
                                            : isUnread
                                                ? "bg-white hover:bg-gray-50"
                                                : "bg-gray-50 hover:bg-gray-100"
                                            }`}
                                    >
                                        <div className="mt-0.5 shrink-0">
                                            <StarButton starred={ticket.isStarred} onToggle={() => toggleStarred(ticket, !ticket.isStarred)} />
                                        </div>
                                        <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${isUnread ? "bg-indigo-100 text-indigo-700" : "bg-gray-200 text-gray-500"
                                            }`}>
                                            {(ticket.name || ticket.email || "?").charAt(0).toUpperCase()}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <p className={`flex min-w-0 items-center gap-1.5 truncate text-sm ${isUnread ? "font-bold text-gray-900" : "font-normal text-gray-500"
                                                    }`}>
                                                    <span className="truncate">{ticket.name || ticket.email}</span>
                                                    {isUnread && <span className="h-2 w-2 shrink-0 rounded-full bg-blue-500" aria-label="Chưa đọc" />}
                                                </p>
                                                <span className="shrink-0 text-[11px] text-gray-400">
                                                    {formatRelative(ticket.createdAt)}
                                                </span>
                                            </div>
                                            <p className={`truncate text-xs ${isUnread ? "font-semibold text-gray-800" : "font-normal text-gray-400"}`}>
                                                {ticket.subject}
                                            </p>
                                            <p className="mt-0.5 truncate text-xs text-gray-400">{ticket.email}</p>
                                            <p className="mt-0.5 line-clamp-1 text-xs text-gray-400">{ticket.preview || ticket.message || "—"}</p>
                                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                                <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600">
                                                    {categoryOf(ticket)}
                                                </span>
                                                {!!ticket.replyCount && (
                                                    <span className="text-[10px] font-medium text-gray-500">{ticket.replyCount} phản hồi</span>
                                                )}
                                                {!isUnread && <StatusBadge status={ticket.status} />}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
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

                {/* ===== Chi tiết / Conversation ===== */}
                <section className={`min-h-0 flex-col bg-white ${selectedId ? "flex" : "hidden lg:flex"}`}>
                    {!selectedId ? (
                        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
                            <MailOpen size={40} className="text-gray-300" />
                            <p className="text-sm font-medium text-gray-600">Chọn một yêu cầu để xem chi tiết</p>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-4 py-3">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={closeDetail}
                                            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 lg:hidden"
                                            aria-label="Quay lại danh sách"
                                        >
                                            <ChevronLeft size={18} />
                                        </button>
                                        <h2 className="truncate text-base font-semibold text-gray-900">
                                            {loadingDetail || !selectedTicket ? "Đang tải..." : selectedTicket.subject}
                                        </h2>
                                    </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                    {selectedTicket && (
                                        <StarButton starred={selectedTicket.isStarred} onToggle={() => toggleStarred(selectedTicket, !selectedTicket.isStarred)} size={18} />
                                    )}
                                    {isTrash ? (
                                        <button
                                            type="button"
                                            onClick={handleRestore}
                                            disabled={acting}
                                            title="Khôi phục"
                                            className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                                        >
                                            <RotateCcw size={16} />
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={handleDelete}
                                            disabled={acting}
                                            title="Xóa"
                                            className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={closeDetail}
                                        className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-50"
                                        aria-label="Đóng"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            </div>

                            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
                                {loadingDetail ? (
                                    <div className="space-y-3">
                                        {[0, 1, 2].map((i) => (
                                            <div key={i} className="h-4 animate-pulse rounded bg-gray-100" />
                                        ))}
                                    </div>
                                ) : detailError ? (
                                    <Alert variant="error">{detailError}</Alert>
                                ) : selectedTicket ? (
                                    <>
                                        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                                            <span>{formatDateTime(selectedTicket.createdAt)}</span>
                                            <StatusBadge status={selectedTicket.status} />
                                            <span className="rounded bg-gray-100 px-1.5 py-0.5 font-medium text-gray-600">{categoryOf(selectedTicket)}</span>
                                            {selectedTicket.event?.name && (
                                                <span className="rounded bg-gray-100 px-1.5 py-0.5 font-medium text-gray-600">
                                                    {selectedTicket.event.name}
                                                </span>
                                            )}
                                        </div>

                                        {/* Lịch sử trao đổi */}
                                        <div className="mt-4 space-y-4">
                                            {conversation.map((msg) => (
                                                <article key={msg.id} className="flex gap-3">
                                                    <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${msg.fromUser ? "bg-indigo-100 text-indigo-700" : "bg-blue-100 text-blue-700"
                                                        }`}>
                                                        {(msg.senderName || "?").charAt(0).toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex flex-wrap items-center gap-2 text-xs">
                                                            <span className="font-semibold text-gray-800">{msg.senderName}</span>
                                                            {msg.senderEmail && <span className="text-gray-400">&lt;{msg.senderEmail}&gt;</span>}
                                                            <span className="text-gray-400">{formatDateTime(msg.createdAt)}</span>
                                                            {msg.status && (
                                                                <Badge tone={msg.status === "SENT" ? "success" : msg.status === "FAILED" ? "danger" : "warning"} size="xs">
                                                                    {msg.status === "SENT" ? "Đã gửi" : msg.status === "FAILED" ? "Gửi thất bại" : "Đang lưu"}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                        <div
                                                            className="prose prose-sm mt-1 max-w-none text-sm leading-relaxed text-gray-800"
                                                            dangerouslySetInnerHTML={{ __html: msg.contentHtml }}
                                                        />
                                                    </div>
                                                </article>
                                            ))}
                                        </div>
                                    </>
                                ) : null}
                            </div>

                            {/* Phản hồi: gửi thành công tự động chuyển ticket sang Đã gửi */}
                            {selectedTicket && !isTrash && (
                                <div className="border-t border-gray-100 px-4 py-3">
                                    <form onSubmit={handleSendReply} className="space-y-2">
                                        <div className="flex items-center gap-2 text-xs text-gray-500">
                                            <Reply size={14} />
                                            <span>
                                                Phản hồi tới <span className="font-medium text-gray-700">{selectedTicket.email}</span>
                                            </span>
                                        </div>
                                        <input
                                            type="text"
                                            name="replySubject"
                                            value={replySubject}
                                            onChange={(e) => setReplySubject(e.target.value)}
                                            maxLength={200}
                                            placeholder="Tiêu đề phản hồi"
                                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        />
                                        <TextEditor
                                            name="replyContent"
                                            value={replyContent}
                                            onChange={(e) => setReplyContent(e.target.value)}
                                            placeholder="Nhập nội dung phản hồi..."
                                            minHeight={110}
                                        />
                                        <div className="flex justify-end">
                                            <button
                                                type="submit"
                                                disabled={sending}
                                                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                            >
                                                <Send size={14} />
                                                {sending ? "Đang gửi..." : "Gửi phản hồi"}
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            )}
                        </>
                    )}
                </section>
            </div>
        </div>
    );
}
