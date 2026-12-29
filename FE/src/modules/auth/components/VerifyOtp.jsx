import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { verifyOtp, resendOtp } from "../services/authService";
import OtpInput from "./OtpInput";
import { useAlert } from "../../../contexts/AlertContext";

function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();
  const { showAlert } = useAlert();

  const [email] = useState(location.state?.email || '');
  const [otp, setOtp] = useState("");

  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [otpFocusKey, setOtpFocusKey] = useState(0);

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (!email) {
      showAlert("error", "Email không tồn tại trong hệ thống. Vui lòng thử lại.");
      setLoading(false);
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setOtp("");
      setOtpFocusKey((k) => k + 1);
      showAlert("error", "Mã OTP phải là mã bao gồm 6 chữ số.");
      setLoading(false);
      return;
    }

    try {
      await verifyOtp(email, otp);
      showAlert("success", "Xác thực OTP thành công! Bạn có thể đăng nhập ngay bây giờ.");

      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 2000);
    } catch (error) {
      setOtp("");
      setOtpFocusKey((k) => k + 1);
      showAlert("error", error.message || "Xác thực OTP thất bại. Vui lòng thử lại!");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setResendLoading(true);

    if (!email) {
      showAlert("error", "Email không tồn tại trong hệ thống. Vui lòng thử lại.");
      setResendLoading(false);
      return;
    }

    try {
      await resendOtp(email);
      setOtp("");
      setOtpFocusKey((k) => k + 1);
      showAlert("success", "Mã OTP đã được gửi lại. Vui lòng kiểm tra email của bạn.");
    } catch (error) {
      showAlert("error", error.message || "Gửi lại OTP thất bại. Vui lòng thử lại!");
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <form onSubmit={handleVerifyOtp} className="space-y-5">
      <div className="mt-4">
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Mã OTP
        </label>

        <OtpInput
          value={otp}
          onChange={(val) => setOtp(val)}
          disabled={loading}
          autoFocus
          focusTrigger={otpFocusKey}
        />
      </div>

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
          type="button"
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