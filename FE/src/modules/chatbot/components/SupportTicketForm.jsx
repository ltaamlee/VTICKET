import { useState, useEffect } from "react";
import { Send, X, CheckCircle2 } from "lucide-react";
import { chatbotService } from "../services/chatbot.service";
import { apiRequest } from "../../../services/api";

const SUPPORT_TOPICS = [
  { value: "event", label: "Vấn đề về sự kiện" },
  { value: "Chưa nhận email vé QR", label: "Chưa nhận email vé QR" },
  { value: "Lỗi thanh toán SePay / Đơn hàng", label: "Lỗi thanh toán SePay / Đơn hàng" },
  { value: "Vấn đề tài khoản / Đăng nhập", label: "Vấn đề tài khoản / Đăng nhập" },
  { value: "other", label: "Vấn đề khác" },
];

function getStoredUser() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function SupportTicketForm({ supportInfo, onClose, onSuccess }) {
  const storedUser = getStoredUser();
  const [form, setForm] = useState({
    name: storedUser?.fullName || storedUser?.username || "",
    email: storedUser?.email || "",
    topic: "event",
    customSubject: "",
    eventId: "",
    message: "",
  });
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [doneInfo, setDoneInfo] = useState(null);

  useEffect(() => {
    if (form.topic !== "event" || events.length > 0) return;
    setLoadingEvents(true);
    apiRequest("/events?limit=50")
      .then((res) => {
        const list = res?.data?.events || res?.data || [];
        setEvents(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        setEvents([]);
      })
      .finally(() => setLoadingEvents(false));
  }, [form.topic, events.length]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const isEventTopic = form.topic === "event";
    if (isEventTopic && !form.eventId) {
      setError("Vui lòng chọn sự kiện cần hỗ trợ.");
      return;
    }

    const resolvedSubject =
      form.topic === "other"
        ? form.customSubject.trim()
        : isEventTopic
          ? "Hỗ trợ về sự kiện"
          : form.topic;

    if (!resolvedSubject) {
      setError("Vui lòng nhập chủ đề cần hỗ trợ.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await chatbotService.createSupportTicket({
        name: form.name,
        email: form.email,
        subject: resolvedSubject,
        message: form.message,
        eventId: isEventTopic ? form.eventId : null,
      });
      setDoneInfo({
        ticketId: res?.data?.ticket?.id,
        routedTo: res?.data?.routedTo,
      });
      onSuccess?.(res?.data?.ticket?.id);
    } catch (err) {
      setError(err?.message || "Không thể gửi yêu cầu hỗ trợ. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  if (doneInfo) {
    return (
      <div className="fixed top-5 right-5 z-[60] max-w-sm p-3.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs shadow-lg space-y-1">
        <div className="flex items-center justify-between gap-3">
          <span className="font-semibold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            Đã gửi phiếu hỗ trợ thành công
          </span>
          <button onClick={onClose} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <p className="text-emerald-800">
          {doneInfo.routedTo === "ORGANIZER"
            ? "Yêu cầu của bạn đã được chuyển tới Ban Tổ Chức sự kiện để xử lý."
            : "Bộ phận CSKH sẽ phản hồi qua email của bạn sớm nhất."}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-xs"
    >
      <div className="flex items-center justify-between">
        <span className="font-semibold text-slate-800">Liên hệ CSKH</span>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <p className="text-[11px] text-slate-500">
        Email: <span className="font-medium text-slate-700">{supportInfo?.email}</span> • Hotline:{" "}
        <span className="font-medium text-slate-700">{supportInfo?.hotline}</span>
      </p>

      {error && <p className="text-red-600 text-[11px]">{error}</p>}

      <input
        type="text"
        required
        placeholder="Họ và tên"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-indigo-500"
      />
      <input
        type="email"
        required
        placeholder="Email liên hệ"
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-indigo-500"
      />

      <select
        value={form.topic}
        onChange={(e) => setForm({ ...form, topic: e.target.value, eventId: "" })}
        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-indigo-500"
      >
        {SUPPORT_TOPICS.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </select>

      {form.topic === "event" && (
        <select
          required
          value={form.eventId}
          onChange={(e) => setForm({ ...form, eventId: e.target.value })}
          disabled={loadingEvents}
          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-indigo-500"
        >
          <option value="">
            {loadingEvents ? "Đang tải danh sách sự kiện..." : "-- Chọn sự kiện cần hỗ trợ --"}
          </option>
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.name || ev.title}
            </option>
          ))}
        </select>
      )}

      {form.topic === "other" && (
        <input
          type="text"
          required
          placeholder="Nhập chủ đề cần hỗ trợ"
          value={form.customSubject}
          onChange={(e) => setForm({ ...form, customSubject: e.target.value })}
          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-indigo-500"
        />
      )}

      <textarea
        required
        rows={2}
        placeholder="Mô tả chi tiết vấn đề của bạn..."
        value={form.message}
        onChange={(e) => setForm({ ...form, message: e.target.value })}
        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-indigo-500 resize-none"
      />
      <button
        type="submit"
        disabled={submitting}
        className="w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center justify-center gap-1.5 disabled:opacity-50"
      >
        <Send className="w-3.5 h-3.5" />
        {submitting ? "Đang gửi..." : "Gửi yêu cầu hỗ trợ"}
      </button>
    </form>
  );
}
