import { useState } from "react";
import { register } from "../services/authService";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { Alert } from "../../../components/common/Arlet";

function RegisterForm() {
	const navigate = useNavigate();
	const [formData, setFormData] = useState({
		fullName: "",
		email: "",
		password: "",
		confirmPassword: "",
	});

	const [showPassword, setShowPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);
	const [agreedToPolicy, setAgreedToPolicy] = useState(false);
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	const handleChange = (e) => {
		setFormData({
			...formData,
			[e.target.name]: e.target.value,
		});
	};

	const handleSubmit = async (e) => {
		e.preventDefault();

		if (!agreedToPolicy) {
			setError("Vui lòng đồng ý với điều khoản sử dụng trước khi tiếp tục.");
			return;
		}

		setError("");
		setLoading(true);

		try {
			const response = await register(formData);

			console.log("Register response:", response);
			console.log("Register successful");

			// Nếu đăng ký thành công và backend yêu cầu OTP
			// có thể chuyển sang trang verify OTP ở đây
			navigate("/verify-otp", {
				state: { email: formData.email.toLocaleLowerCase() },
			});
		} catch (error) {
			setError(error.message || "Đăng ký thất bại. Vui lòng thử lại!");
		} finally {
			setLoading(false);
		}
	};

	return (
		<form onSubmit={handleSubmit} className="space-y-5">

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

			{/* Error */}
			{error && (
				<Alert
					variant="error"
					icon={AlertCircle}
					onClose={() => setError("")}
					className="fixed top-4 right-4 z-50 max-w-sm shadow-lg"
				>
					{error}
				</Alert>
			)}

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