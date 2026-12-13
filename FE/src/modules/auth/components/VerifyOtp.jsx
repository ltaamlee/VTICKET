import { Link , useLocation, useNavigate} from "react-router-dom";
import { useEffect, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { verifyOtp, resendOtp } from "../services/authService";
import OtpInput from "./OtpInput";

function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState(location.state?.email || '');
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(""), 4000);
    return () => clearTimeout(timer);
  }, [success]);

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    if (!email){
      setError("Email không tồn tại trong hệ thống. Vui lòng thử lại.");
      setLoading(false);
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError("Mã OTP phải là mã bao gồm 6 chữ số.");
      setLoading(false);
      return;
    }

    try{
      await verifyOtp(email, otp);
      setSuccess("Xác thực OTP thành công! Bạn có thể đăng nhập ngay bây giờ.");

      setTimeout(() => {
        navigate("/login", {replace: true});
      }, 2000);
    } catch (error) {
      setError(error.message || "Xác thực OTP thất bại. Vui lòng thử lại!");
    } finally {
      setLoading(false);
    }
  }
    const handleResendOtp = async () => {
      setError("");
      setSuccess("");
      setResendLoading(true);

      if (!email){
        setError("Email không tồn tại trong hệ thống. Vui lòng thử lại.");
        setResendLoading(false);
        return;
      }

      try{
        await resendOtp(email);
        setSuccess("Mã OTP đã được gửi lại. Vui lòng kiểm tra email của bạn.");
      } catch (error) {
        setError(error.message || "Gửi lại OTP thất bại. Vui lòng thử lại!");
      } finally {
        setResendLoading(false);
      }
       
  };

  return (
    <form onSubmit={handleVerifyOtp} className="space-y-5">
        {success && (
          <div className="fixed top-4 right-4 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border border-green-200 bg-white px-4 py-3 text-sm font-medium text-green-700 shadow-lg">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600" />
            <span>{success}</span>
            <button
              type="button"
              onClick={() => setSuccess("")}
              aria-label="Đóng thông báo"
              className="ml-1 text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="mt-4">
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Mã OTP
          </label>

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

        {/* Error */}
        {error && (
          <p className="mb-4 text-sm text-red-500">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-5 w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700"
        >
          {loading ? "Đang xác thực..." : "Xác thực OTP"}
        </button>

        <p className="mt-5 text-center text-sm text-gray-500">
          Chưa nhận được mã?{" "}
          <button
            type="submit"
            onClick={handleResendOtp}
            disabled={resendLoading}
            className="font-semibold text-blue-600 hover:text-blue-700"
          >
            Gửi lại
          </button>
        </p>

        <div className="mt-4 text-center">
          <Link
            to="/login"
            className="text-sm font-medium text-green-600 hover:text-green-700"
          >
            Quay lại đăng nhập
          </Link>
        </div>
      </form>
  );
}

export default VerifyOtp;