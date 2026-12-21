import { useState } from "react";
import { login } from "../services/authService";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { Alert } from "../../../components/common/Arlet";
import GoogleLoginButton from "./GoogleLogin";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { Alert } from "../../../components/common/Arlet";

function LoginForm() {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	const navigate = useNavigate();
	const { login: saveLogin } = useAuth();

	const handleSubmit = async (e) => {
		e.preventDefault();

		setError("");
		setLoading(true);

		try {
			const response = await login(email, password);

			console.log("Login response:", response);

			// Lưu token
			const token = response.data.token;
			localStorage.setItem("token", token);

			const user = response.data.user;

			if (!user) {
				throw new Error("Không tìm thấy thông tin người dùng.");
			}

			saveLogin({ token, user });

			const from = location.state?.from;
			const isSafeFrom =
				from?.startsWith("/") &&
				!from.startsWith("//") &&
				(!from.startsWith("/admin") || user.role === "ADMIN") &&
				(!from.startsWith("/organizer") || from === "/organizer/register" || user.role === "ORGANIZER");

			if (isSafeFrom) {
				navigate(from, { replace: true });
			} else if (user.role === "ADMIN") {
				navigate("/admin/dashboard", { replace: true });
			} else {
				navigate("/", { replace: true });
			}
		} catch (error) {
			setError(error.message || "Đăng nhập thất bại.");
		} finally {
			setLoading(false);
		}
	};

	return (
		<form onSubmit={handleSubmit} className="space-y-5">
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
					value={email}
					onChange={(e) => setEmail(e.target.value)}
					placeholder="abc@vticket.com"
					className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
					required
				/>
			</div>

			{/* Password */}
			<div>
				<div className="mb-2 flex items-center justify-between">
					<label
						htmlFor="password"
						className="text-sm font-medium text-gray-700"
					>
						Password
					</label>

					<Link
						to="/forgot-password"
						className="text-sm text-blue-600 hover:text-blue-700"
					>
						Quên mật khẩu?
					</Link>
				</div>

				<div className="relative">
					<input
						id="password"
						type={showPassword ? "text" : "password"}
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						placeholder="Mật khẩu"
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

			{/* Error */}
			{error && (
				<Alert variant="error" icon={AlertCircle} duration={0}>
					{error}
				</Alert>
			)}

			{/* Button */}
			<button
				type="submit"
				disabled={loading}
				className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
			>
				{loading ? "Đang đăng nhập..." : "Đăng nhập"}
			</button>

			<p className="text-center text-sm text-gray-500">hoặc</p>

			{/* Login with Google */}
			<GoogleLoginButton />
		</form>
	);
}

export default LoginForm;
