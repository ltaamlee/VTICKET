import { useState } from "react";
import { register } from "../services/authService";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAlert } from "../../../contexts/AlertContext";
import { useSystemSettings } from "../../../contexts/SystemSettingsContext";
import {
	getPasswordRequirementText,
	validateEmail,
	validatePassword,
} from "../../../utils/passwordValidation";

function RegisterForm() {
	const navigate = useNavigate();
	const { showAlert } = useAlert();
	const { settings } = useSystemSettings();
	const passwordPolicy = settings?.passwordPolicy;
	const [formData, setFormData] = useState({
		fullName: "",
		email: "",
		password: "",
		confirmPassword: "",
	});

	const [showPassword, setShowPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);
	const [agreedToPolicy, setAgreedToPolicy] = useState(false);
	const [loading, setLoading] = useState(false);

	const handleChange = (e) => {
		setFormData({
			...formData,
			[e.target.name]: e.target.value,
		});
	};

	const handleSubmit = async (e) => {
		e.preventDefault();

		if (!formData.fullName.trim() || formData.fullName.trim().length < 2) {
			showAlert("error", "Họ và tên phải có tối thiểu 2 ký tự");
			return;
		}

		const emailError = validateEmail(formData.email);
		if (emailError) {
			showAlert("error", emailError);
			return;
		}

		const passwordError = validatePassword(
			formData.password,
			formData.confirmPassword,
			passwordPolicy,
			{
				label: "Mật khẩu",
				mismatchMessage: "Mật khẩu xác nhận không khớp",
			}
		);
		if (passwordError) {
			showAlert("error", passwordError);
			return;
		}

		if (!agreedToPolicy) {
			showAlert("error", "Vui lòng đồng ý với điều khoản sử dụng trước khi tiếp tục.");
			return;
		}

		setLoading(true);

		try {
			await register(formData);
			showAlert("success", "Đăng ký thành công! Vui lòng kiểm tra email để xác thực OTP.");

			// Nếu đăng ký thành công và backend yêu cầu OTP
			// có thể chuyển sang trang verify OTP ở đây
			navigate("/verify-otp", {
				state: { email: formData.email.toLocaleLowerCase() },
			});
		} catch (error) {
			showAlert("error", error.message || "Đăng ký thất bại. Vui lòng thử lại!");
		} finally {
			setLoading(false);
		}
	};

	return (
		<form onSubmit={handleSubmit} noValidate className="space-y-5">

			{/* Full Name */}
			<div>
				<label
					htmlFor="fullName"
					className="mb-2 block text-sm font-medium text-gray-700"
				>
					Họ và Tên
				</label>

				<input
					id="fullName"
					type="text"
					name="fullName"
					value={formData.fullName}
					onChange={handleChange}
					placeholder="Nguyễn Văn A"
					className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
					required
				/>
			</div>

			{/* Email */}
			<div>
				<label
					htmlFor="email"
					className="mb-2 block text-sm font-medium text-gray-700"
				>
					Email
				</label>

				<input
					id="email"
					type="email"
					name="email"
					value={formData.email}
					onChange={handleChange}
					placeholder="abc@vticket.com"
					className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
					required
				/>
			</div>

			{/* Password */}
			<div>
				<label
					htmlFor="password"
					className="mb-2 block text-sm font-medium text-gray-700"
				>
					Password
				</label>

				<div className="relative">
					<input
						id="password"
						type={showPassword ? "text" : "password"}
						name="password"
						value={formData.password}
						onChange={handleChange}
						placeholder="********"
						className="w-full rounded-lg border border-gray-300 px-4 py-3 pr-11 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
						required
					/>
					<button
						type="button"
						onClick={() => setShowPassword((prev) => !prev)}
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
				<p className="mt-1.5 text-xs text-gray-400">
					{getPasswordRequirementText(passwordPolicy)}
				</p>
			</div>

			{/* Confirm Password */}
			<div>
				<label
					htmlFor="confirmPassword"
					className="mb-2 block text-sm font-medium text-gray-700"
				>
					Confirm Password
				</label>

				<div className="relative">
					<input
						id="confirmPassword"
						type={showConfirmPassword ? "text" : "password"}
						name="confirmPassword"
						value={formData.confirmPassword}
						onChange={handleChange}
						placeholder="********"
						className="w-full rounded-lg border border-gray-300 px-4 py-3 pr-11 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
						required
					/>
					<button
						type="button"
						onClick={() => setShowConfirmPassword((prev) => !prev)}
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

			{/* Privacy Policy Consent */}
			<div className="flex items-start gap-2.5">
				<input
					id="agreedToPolicy"
					type="checkbox"
					checked={agreedToPolicy}
					onChange={(e) => setAgreedToPolicy(e.target.checked)}
					className="mt-1 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
				/>
				<label htmlFor="agreedToPolicy" className="text-sm text-gray-600 leading-snug">
					Tôi đã đọc và đồng ý với{" "}
					<Link
						to="/privacy-policy"
						target="_blank"
						rel="noopener noreferrer"
						onClick={(e) => e.stopPropagation()}
						className="font-semibold text-gray-900 hover:underline"
					>
						Chính sách bảo mật
					</Link>{" "}
					và{" "}
					<Link
						to="/terms-of-use"
						target="_blank"
						rel="noopener noreferrer"
						onClick={(e) => e.stopPropagation()}
						className="font-semibold text-gray-900 hover:underline"
					>
						Điều khoản sử dụng
					</Link>
					.
				</label>
			</div>

			{/* Submit Button */}
			<button
				type="submit"
				disabled={loading}
				className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
			>
				{loading ? "Đang đăng ký..." : "Đăng ký"}
			</button>

		</form>
	);
}

export default RegisterForm;