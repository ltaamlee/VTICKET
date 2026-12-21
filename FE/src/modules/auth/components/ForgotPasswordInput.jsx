import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  forgotPassword,
  verifyForgotPasswordOtp,
  resetPassword,
} from "../services/authService";
import { Mail, Lock, Eye, EyeOff, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import OtpInput from "./OtpInput";
import { Alert } from "../../../components/common/Arlet";

function ForgotPasswordInput() {
  const navigate = useNavigate();
  const passwordInputRef = useRef(null);

  // Step 1: Nhập email | Step 2: Nhập OTP | Step 3: Đặt lại mật khẩu mới
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const [countdown, setCountdown] = useState(0);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(""), 4000);
    return () => clearTimeout(timer);
  }, [success]);

  useEffect(() => {
    if (step === 3) {
      passwordInputRef.current?.focus();
    }
  }, [step]);

  // Bước 1: Gửi OTP đến email
  const handleSendEmail = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Vui lòng nhập địa chỉ email");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError("Định dạng email không hợp lệ");
      return;
    }

    setLoading(true);
    try {
      await forgotPassword(email.trim());
      setOtp("");
      setResetToken("");
      setSuccess("Mã OTP đã được gửi đến email của bạn.");
      setStep(2);
      setCountdown(60);
    } catch (err) {
      setError(err.message || "Gửi mã OTP thất bại. Vui lòng thử lại");
    } finally {
      setLoading(false);
    }
  };

  // Gửi lại mã OTP
  const handleResendOtp = async () => {
    if (countdown > 0 || resending) return;
    setError("");
    setSuccess("");
    setResending(true);

    try {
      await forgotPassword(email.trim());
      setOtp("");
      setSuccess("Đã gửi lại mã OTP mới đến email của bạn.");
      setCountdown(60);
    } catch (err) {
      setError(err.message || "Không thể gửi lại mã OTP");
    } finally {
      setResending(false);
    }
  };

  // Bước 2: Xác thực OTP để nhận resetToken
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!/^\d{6}$/.test(otp.trim())) {
      setError("Vui lòng nhập đủ 6 chữ số OTP");
      return;
    }

    setLoading(true);
    try {
      const response = await verifyForgotPasswordOtp(email.trim(), otp.trim());
      setResetToken(response?.data?.resetToken || "");
      setSuccess("Xác thực OTP thành công.");
      setStep(3);
    } catch (err) {
      setError(err.message || "Mã OTP không đúng hoặc đã hết hạn");
    } finally {
      setLoading(false);
    }
  };

  // Bước 3: Đặt lại mật khẩu mới bằng resetToken
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!password) {
      setError("Vui lòng nhập mật khẩu mới");
      return;
    }

    if (password.length < 8) {
      setError("Mật khẩu mới phải có tối thiểu 8 ký tự");
      return;
    }

    if (!/[A-Z]/.test(password)) {
      setError("Mật khẩu mới phải chứa ít nhất 1 chữ cái in hoa (A-Z)");
      return;
    }

    if (!/[0-9]/.test(password)) {
      setError("Mật khẩu mới phải chứa ít nhất 1 chữ số (0-9)");
      return;
    }

    if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
      setError("Mật khẩu mới phải chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*...)");
      return;
    }

    if (password !== confirmPassword) {
      setError("Xác nhận mật khẩu không khớp");
      return;
    }

    setLoading(true);
    try {
      await resetPassword({
        resetToken,
        password,
        confirmPassword,
      });

      setSuccess("Đặt lại mật khẩu thành công! Đang chuyển về trang đăng nhập...");
      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1500);
    } catch (err) {
      setError(err.message || "Đặt lại mật khẩu thất bại. Vui lòng thử lại");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {success && (
        <Alert
          variant="success"
          icon={CheckCircle2}
          onClose={() => setSuccess("")}
          className="fixed top-4 right-4 z-50 max-w-sm shadow-lg"
        >
          {success}
        </Alert>
      )}

      {/* Thông báo lỗi */}
      {error && (
        <Alert variant="error" icon={AlertCircle} duration={0} className="mb-4">
          {error}
        </Alert>
      )}

      {
        step === 1 && (
          /* ================= BƯỚC 1: NHẬP EMAIL ================= */
          <form onSubmit={handleSendEmail} noValidate className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Quên mật khẩu</h2>
              <p className="mt-1 text-sm text-gray-500">
                Nhập email để nhận mã OTP đặt lại mật khẩu.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Địa chỉ Email
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                  placeholder="example@vticket.com"
                  disabled={loading}
                  autoFocus
                  className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
            >
              {loading ? "Đang gửi mã..." : "Gửi mã xác thực"}
            </button>
          </form>
        )
      }

      {
        step === 2 && (
          /* ================= BƯỚC 2: NHẬP & XÁC THỰC OTP ================= */
          <form onSubmit={handleVerifyOtp} noValidate className="space-y-5">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">Nhập mã OTP</h2>
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setOtp("");
                    setError("");
                  }}
                  className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Đổi email
                </button>
              </div>
              <p className="mt-1 text-xs text-gray-500">{email}</p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">
                  Mã OTP
                </label>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={countdown > 0 || resending || loading}
                  className="text-xs font-medium text-blue-600 hover:text-blue-800 disabled:cursor-not-allowed disabled:text-gray-400"
                >
                  {resending
                    ? "Đang gửi..."
                    : countdown > 0
                      ? `Gửi lại sau ${countdown}s`
                      : "Gửi lại OTP"}
                </button>
              </div>
              <OtpInput
                value={otp}
                onChange={(val) => {
                  setOtp(val);
                  setError("");
                }}
                disabled={loading}
                autoFocus
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
            >
              {loading ? "Đang xác thực..." : "Xác nhận OTP"}
            </button>
          </form>
        )
      }

      {
        step === 3 && (
          /* ================= BƯỚC 3: ĐẶT LẠI MẬT KHẨU ================= */
          <form onSubmit={handleResetPassword} noValidate className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Đặt lại mật khẩu</h2>
              <p className="mt-1 text-xs text-gray-500">{email}</p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Mật khẩu mới
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  ref={passwordInputRef}
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Nhập mật khẩu mới"
                  disabled={loading}
                  className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Xác nhận mật khẩu mới
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Nhập lại mật khẩu mới"
                  disabled={loading}
                  className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? "Ẩn mật khẩu xác nhận" : "Hiện mật khẩu xác nhận"}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
            >
              {loading ? "Đang xử lý..." : "Lưu mật khẩu mới"}
            </button>
          </form>
        )
      }
    </div >
  );
}

export default ForgotPasswordInput;