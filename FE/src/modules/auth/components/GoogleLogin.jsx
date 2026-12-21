import { memo, useCallback, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useLocation, useNavigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { googleLogin } from "../services/authService";
import { getPostLoginRedirect } from "../utils/authRedirect";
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

                const targetPath = getPostLoginRedirect(
                    data.user,
                    location.state?.from
                );
                navigate(targetPath, { replace: true });
            } catch (error) {
                console.error("Google login error:", error);
                setError(
                    error.message ||
                    error.response?.data?.message ||
                    "Đăng nhập bằng Google thất bại."
                );
            }
        },
        [saveLogin, navigate, location.state]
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