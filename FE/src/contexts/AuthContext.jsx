import { createContext, useContext, useEffect, useState } from "react";
import { getDefaultRoleDashboard } from "../modules/auth/utils/authRedirect";
import { logoutApi } from "../modules/auth/services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        try {
            const savedUser = localStorage.getItem("user");
            return savedUser ? JSON.parse(savedUser) : null;
        } catch {
            localStorage.removeItem("user");
            return null;
        }
    });

    const [token, setToken] = useState(
        () => localStorage.getItem("token") || null
    );

    useEffect(() => {
        const handleTokenRefreshed = (event) => {
            const { token: newToken, user: refreshedUser } = event.detail || {};
            if (newToken) {
                setToken(newToken);
            }
            if (refreshedUser) {
                setUser(refreshedUser);
            }
        };

        const handleSessionExpired = () => {
            setToken(null);
            setUser(null);
        };

        window.addEventListener("auth:token-refreshed", handleTokenRefreshed);
        window.addEventListener("auth:session-expired", handleSessionExpired);

        return () => {
            window.removeEventListener("auth:token-refreshed", handleTokenRefreshed);
            window.removeEventListener("auth:session-expired", handleSessionExpired);
        };
    }, []);

    const login = (data) => {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));

        setToken(data.token);
        setUser(data.user);
    }

    const logout = () => {
        logoutApi().catch(() => { });
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setToken(null);
        setUser(null);

        window.history.replaceState(null, "", getDefaultRoleDashboard());
    }

    const updateUser = (updatedFields) => {
        const updated = { ...user, ...updatedFields };
        localStorage.setItem("user", JSON.stringify(updated));
        setUser(updated);
    }

    const value = {
        user,
        token,
        isAuthenticated: Boolean(token),
        login,
        logout,
        updateUser,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used within AuthProvider");
    }

    return context;
}