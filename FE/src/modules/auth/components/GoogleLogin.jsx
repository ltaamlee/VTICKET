import { memo, useCallback } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { useAlert } from "../../../contexts/AlertContext";
import { googleLogin } from "../services/authService";
import { getPostLoginRedirect } from "../utils/authRedirect";

function GoogleLoginButton() {
    const { login: saveLogin } = useAuth();
    const { showAlert } = useAlert();
    const navigate = useNavigate();
    const location = useLocation();

    const handleSuccess = useCallback(
        async (credentialResponse) => {
            try {
                const response = await googleLogin(credentialResponse.credential);
                const data = response.data;

                saveLogin({
                    token: data.token,
                    user: data.user,
                });
                showAlert("success", "Đăng nhập thành công!");

                const targetPath = getPostLoginRedirect(
                    data.user,
                    location.state?.from
                );
                navigate(targetPath, { replace: true });
            } catch (error) {
                console.error("Google login error:", error);
                showAlert(
                    "error",
                    error.message ||
                    error.response?.data?.message ||
                    "Đăng nhập bằng Google thất bại."
                );
            }
        },
        [saveLogin, showAlert, navigate, location.state]
    );

    const handleError = useCallback(() => {
        showAlert("error", "Không thể đăng nhập bằng Google.");
    }, [showAlert]);

    return (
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
    );
}

export default memo(GoogleLoginButton);