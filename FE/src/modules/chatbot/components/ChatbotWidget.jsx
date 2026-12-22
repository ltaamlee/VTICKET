import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, RotateCcw, Headset } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { useChatbot } from "../hooks/useChatbot";
import ChatEventCard from "./ChatEventCard";
import SupportTicketForm from "./SupportTicketForm";

const QUICK_REPLIES = [
    "Sự kiện sắp diễn ra",
    "Hướng dẫn đặt vé",
    "Tra cứu đơn hàng của tôi",
    "Liên hệ CSKH",
];

function renderFormattedText(text) {
    if (!text) return null;
    const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
            return (
                <strong key={idx} className="font-bold text-slate-900">
                    {part.slice(2, -2)}
                </strong>
            );
        }
        return part;
    });
}

export default function ChatbotWidget() {
    const { user } = useAuth();
    const role = user?.role;

    // Chỉ hiển thị cho Guest (chưa đăng nhập) và USER
    if (role && role !== "USER") {
        return null;
    }

    const pathname = typeof window !== "undefined" ? window.location.pathname : "";
    if (pathname.startsWith("/admin") || pathname.startsWith("/organizer")) {
        return null;
    }

    return <ChatbotWidgetContent />;
}

function ChatbotWidgetContent() {
    const {
        isOpen,
        setIsOpen,
        messages,
        isLoading,
        showSupportForm,
        setShowSupportForm,
        supportInfo,
        sendMessage,
        resetChat,
    } = useChatbot();

    const [input, setInput] = useState("");
    const [modalOpen, setModalOpen] = useState(false);
    const messagesEndRef = useRef(null);
    const quickRepliesRef = useRef(null);
    const dragState = useRef({ isDown: false, startX: 0, scrollLeft: 0, moved: false });

    useEffect(() => {
        const onModal = (event) => setModalOpen(Boolean(event.detail?.open));
        window.addEventListener("vticket:modal", onModal);
        return () => window.removeEventListener("vticket:modal", onModal);
    }, []);

    useEffect(() => {
        if (isOpen) {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages, isLoading, showSupportForm, isOpen]);

    if (modalOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;
        sendMessage(input);
        setInput("");
    };

    const handleQuickReply = (text) => {
        if (dragState.current.moved) return;
        if (text === "Liên hệ CSKH") {
            setShowSupportForm(true);
            return;
        }
        sendMessage(text);
    };

    const handleQuickMouseDown = (e) => {
        const el = quickRepliesRef.current;
        if (!el) return;
        dragState.current = {
            isDown: true,
            startX: e.pageX - el.offsetLeft,
            scrollLeft: el.scrollLeft,
            moved: false,
        };
    };

    const handleQuickMouseMove = (e) => {
        if (!dragState.current.isDown) return;
        const el = quickRepliesRef.current;
        if (!el) return;
        const x = e.pageX - el.offsetLeft;
        const walk = x - dragState.current.startX;
        if (Math.abs(walk) > 4) {
            dragState.current.moved = true;
        }
        el.scrollLeft = dragState.current.scrollLeft - walk;
    };

    const handleQuickMouseUpOrLeave = () => {
        dragState.current.isDown = false;
    };

    const handleQuickWheel = (e) => {
        const el = quickRepliesRef.current;
        if (!el) return;
        if (e.deltaY !== 0) {
            el.scrollLeft += e.deltaY;
        }
    };

    return (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
            {isOpen && (
                <div className="mb-3 w-[360px] max-w-[calc(100vw-2rem)] h-[520px] max-h-[calc(100vh-6rem)] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
                    {/* Header */}
                    <div className="px-4 py-3 bg-indigo-600 text-white flex items-center justify-between shrink-0">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm overflow-hidden p-1">
                                <img
                                    src="/vticket-logo.png"
                                    alt="VTICKET"
                                    className="w-full h-full object-contain"
                                />
                            </div>
                            <div>
                                <h3 className="text-sm font-semibold leading-tight">Trợ lý AI VTICKET</h3>
                            </div>
                        </div>
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => setShowSupportForm((prev) => !prev)}
                                title="Liên hệ CSKH"
                                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
                            >
                                <Headset className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={resetChat}
                                title="Cuộc trò chuyện mới"
                                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
                            >
                                <RotateCcw className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                title="Đóng"
                                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 space-y-3 bg-slate-50">
                        {messages.map((msg) => {
                            const isUser = msg.role === "user";
                            return (
                                <div
                                    key={msg.id}
                                    className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                                >
                                    <div
                                        className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed whitespace-pre-wrap ${isUser
                                            ? "bg-indigo-600 text-white rounded-br-sm"
                                            : "bg-white text-slate-800 border border-slate-200 rounded-bl-sm"
                                            }`}
                                    >
                                        {isUser ? msg.content : renderFormattedText(msg.content)}
                                    </div>
                                    {!isUser && msg.suggestedEvents?.length > 0 && (
                                        <div className="mt-2 w-[85%] space-y-1.5">
                                            {msg.suggestedEvents.map((ev) => (
                                                <ChatEventCard key={ev.id} event={ev} />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        {isLoading && (
                            <div className="flex items-start">
                                <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-3.5 py-2 text-xs text-slate-400">
                                    Đang trả lời...
                                </div>
                            </div>
                        )}

                        {showSupportForm && (
                            <SupportTicketForm
                                supportInfo={supportInfo}
                                onClose={() => setShowSupportForm(false)}
                            />
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    {/* Quick Replies */}
                    <div
                        ref={quickRepliesRef}
                        onMouseDown={handleQuickMouseDown}
                        onMouseMove={handleQuickMouseMove}
                        onMouseUp={handleQuickMouseUpOrLeave}
                        onMouseLeave={handleQuickMouseUpOrLeave}
                        onWheel={handleQuickWheel}
                        className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto shrink-0 cursor-grab active:cursor-grabbing select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                        {QUICK_REPLIES.map((qr) => (
                            <button
                                key={qr}
                                type="button"
                                onClick={() => handleQuickReply(qr)}
                                className="text-[11px] px-2.5 py-1 rounded-full bg-[#ff5757] hover:bg-[#e64949] text-white whitespace-nowrap transition-colors"
                            >
                                {qr}
                            </button>
                        ))}
                    </div>

                    {/* Input */}
                    <form
                        onSubmit={handleSubmit}
                        className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Nhập câu hỏi của bạn..."
                            className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                        <button
                            type="submit"
                            disabled={!input.trim() || isLoading}
                            className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40 transition-colors"
                        >
                            <Send className="w-4 h-4" />
                        </button>
                    </form>
                </div>
            )}

            {/* Floating Toggle Button */}
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-label="Mở trợ lý AI VTICKET"
                className="w-13 h-13 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
            >
                {isOpen ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
            </button>
        </div>
    );
}
