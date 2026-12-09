import { useState } from "react";
import { Send, X, CheckCircle2 } from "lucide-react";
import { chatbotService } from "../services/chatbot.service";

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
    subject: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await chatbotService.createSupportTicket(form);
      setDone(true);
      onSuccess?.(res?.data?.ticket?.id);
    } catch (err) {
      setError(err?.message || "Không thể gửi yêu cầu hỗ trợ. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-semibold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Đã gửi phiếu hỗ trợ
          </span>
          <button onClick={onClose} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <p>Bộ phận CSKH sẽ phản hồi qua email của bạn sớm nhất.</p>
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
      <input
        type="text"
        required
        placeholder="Chủ đề cần hỗ trợ"
        value={form.subject}
        onChange={(e) => setForm({ ...form, subject: e.target.value })}
        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-indigo-500"
      />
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

