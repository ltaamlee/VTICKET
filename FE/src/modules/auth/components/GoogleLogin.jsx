import { memo, useCallback, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useLocation, useNavigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { useAlert } from "../../../contexts/AlertContext";
import { googleLogin } from "../services/authService";
import { Alert } from "../../../components/common/Arlet";

function GoogleLoginButton() {
    const { login: saveLogin } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [error, setError] = useState("");

    const handleSuccess = useCallback(
        async (credentialResponse) => {
            try {
                const response = await googleLogin(credentialResponse.credential);
                const data = response.data;

                saveLogin({
                    token: data.token,
                    user: data.user,
                });

                const from = location.state?.from;
                const isSafeFrom =
                    from?.startsWith("/") &&
                    !from.startsWith("//") &&
                    (!from.startsWith("/admin") || data.user.role === "ADMIN") &&
                    (!from.startsWith("/organizer") || from === "/organizer/register" || data.user.role === "ORGANIZER");

                if (isSafeFrom) {
                    navigate(from, { replace: true });
                } else if (data.user.role === "ADMIN") {
                    navigate("/admin/dashboard", { replace: true });
                } else if (data.user.role === "ORGANIZER") {
                    navigate("/organizer/dashboard", { replace: true });
                } else {
                    navigate("/", { replace: true });
                }
            } catch (error) {
                console.error("Google login error:", error);
                setError(
                    error.message ||
                    error.response?.data?.message ||
                    "Đăng nhập bằng Google thất bại."
                );
            }
        },
        [saveLogin, navigate, location.state, showAlert]
    );

    const handleError = useCallback(() => {
        setError("Không thể đăng nhập bằng Google.");
    }, []);

    return (
        <>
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
            <div className="flex justify-center">
                <GoogleLogin
                    onSuccess={handleSuccess}
                    onError={handleError}
                    text="continue_with"
                    shape="rectangular"
                    width="320"
                    locale="vi"
                />
            </div>
        </>
    );
}

export default memo(GoogleLoginButton);