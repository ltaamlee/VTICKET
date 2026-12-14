import { useState, useEffect, useCallback, useRef } from "react";
import { chatbotService } from "../services/chatbot.service";

const GUEST_STORAGE_KEY = "vticket_guest_chat_history";

const WELCOME_MESSAGE = {
  id: "welcome",
  role: "model",
  content:
    "Xin chào! Mình là trợ lý AI của **VTICKET**. Mình có thể giúp bạn tìm kiếm sự kiện, giải đáp cách đặt vé/thanh toán, tra cứu đơn hàng hoặc kết nối với bộ phận CSKH.",
  suggestedEvents: [],
};

export function useChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [sessionId, setSessionId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showSupportForm, setShowSupportForm] = useState(false);
  const skipAutoLoadRef = useRef(false);
  const [supportInfo, setSupportInfo] = useState({
    email: "hinatasann832024@gmail.com",
    hotline: "1900 1234",
  });

  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const isLoggedIn = Boolean(token);

  // Sync token changes (login/logout/switch account in same tab or other tabs)
  useEffect(() => {
    const syncToken = () => {
      const current = localStorage.getItem("token");
      setToken((prev) => {
        if (prev !== current) {
          setSessionId(null);
          setMessages([WELCOME_MESSAGE]);
          setShowSupportForm(false);
        }
        return current;
      });
    };

    window.addEventListener("storage", syncToken);
    const interval = setInterval(syncToken, 1000);
    return () => {
      window.removeEventListener("storage", syncToken);
      clearInterval(interval);
    };
  }, []);

  // Load guest history from localStorage or latest session for logged-in user
  useEffect(() => {
    if (!isOpen) return;

    if (!isLoggedIn) {
      try {
        const saved = localStorage.getItem(GUEST_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMessages(parsed);
          }
        }
      } catch {
        // ignore storage parse error
      }
      return;
    }

    if (sessionId || skipAutoLoadRef.current) return;

    chatbotService
      .getSessions()
      .then((res) => {
        const sessions = res?.data || [];
        if (sessions.length > 0) {
          const latestId = sessions[0].id;
          return chatbotService.getSessionDetail(latestId).then((detailRes) => {
            const detail = detailRes?.data;
            if (detail?.messages?.length > 0) {
              setSessionId(detail.id);
              setMessages(
                detail.messages.map((m) => ({
                  id: m.id,
                  role: m.role,
                  content: m.content,
                  suggestedEvents: m.metadata?.suggestedEvents || [],
                }))
              );
            }
          });
        }
      })
      .catch(() => {
        // ignore silent load error
      });
  }, [isOpen, isLoggedIn, sessionId]);

  // Persist guest messages
  useEffect(() => {
    if (!isLoggedIn && messages.length > 1) {
      try {
        localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(messages.slice(-20)));
      } catch {
        // ignore quota error
      }
    }
  }, [messages, isLoggedIn]);

  const sendMessage = useCallback(
    async (text) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;

      const userMsg = {
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmed,
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      try {
        const historyPayload = !isLoggedIn
          ? messages
            .filter((m) => m.id !== "welcome")
            .slice(-10)
            .map((m) => ({ role: m.role, content: m.content }))
          : undefined;

        const res = await chatbotService.sendMessage({
          message: trimmed,
          sessionId,
          history: historyPayload,
        });

        const data = res?.data;
        if (data?.sessionId) setSessionId(data.sessionId);
        if (data?.supportInfo) setSupportInfo(data.supportInfo);

        const botMsg = {
          id: `model-${Date.now()}`,
          role: "model",
          content: data?.reply || "Mình chưa có phản hồi cho yêu cầu này.",
          suggestedEvents: data?.suggestedEvents || [],
        };
        setMessages((prev) => [...prev, botMsg]);
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "model",
            content:
              err?.message ||
              "Xin lỗi, hệ thống đang bận. Bạn có thể thử lại hoặc gửi yêu cầu hỗ trợ CSKH.",
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    },
    [isLoading, isLoggedIn, messages, sessionId]
  );

  const resetChat = useCallback(() => {
    skipAutoLoadRef.current = true;
    setSessionId(null);
    setMessages([WELCOME_MESSAGE]);
    setShowSupportForm(false);
    if (!isLoggedIn) {
      localStorage.removeItem(GUEST_STORAGE_KEY);
    }
  }, [isLoggedIn]);

  return {
    isOpen,
    setIsOpen,
    messages,
    isLoading,
    showSupportForm,
    setShowSupportForm,
    supportInfo,
    sendMessage,
    resetChat,
  };
}

