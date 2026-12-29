import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import { applyBrandTheme } from "../utils/brandTheme";
import { DEFAULT_BRAND_COLOR } from "../utils/brandColor";
import { DEFAULT_PASSWORD_POLICY } from "../utils/passwordValidation";

const DEFAULT_SETTINGS = {
    title: "VTicket",
    logoUrl: "",
    theme: "light",
    primaryColor: DEFAULT_BRAND_COLOR,
    defaultPageSize: 10,
    defaultLanguage: "vi",
    passwordPolicy: DEFAULT_PASSWORD_POLICY,
};

const SystemSettingsContext = createContext({
    settings: DEFAULT_SETTINGS,
    loading: true,
    refreshSettings: async () => { },
    updateLocalSettings: () => { },
});

function applyThemeToDocument(theme) {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const effectiveTheme =
        theme === "system" ? (mediaQuery.matches ? "dark" : "light") : theme;

    root.classList.toggle("dark", effectiveTheme === "dark");
    root.setAttribute("data-theme", effectiveTheme);
}

export function SystemSettingsProvider({ children }) {
    const [settings, setSettings] = useState(DEFAULT_SETTINGS);
    const [loading, setLoading] = useState(true);

    const refreshSettings = useCallback(async () => {
        try {
            const response = await apiRequest("/settings");
            const data = response?.data ?? response;
            if (data && typeof data === "object") {
                setSettings((prev) => ({
                    ...prev,
                    ...data,
                }));
            }
        } catch {
            // Keep default settings if public settings endpoint is unreachable
        } finally {
            setLoading(false);
        }
    }, []);

    const updateLocalSettings = useCallback((partial) => {
        setSettings((prev) => ({
            ...prev,
            ...partial,
        }));
    }, []);

    useEffect(() => {
        refreshSettings();
    }, [refreshSettings]);

    useEffect(() => {
        document.title = settings.title || "VTicket";

        // Ghi lai toan bo bien --color-* cua Tailwind de mau chu dao
        // ap dung cho moi class dang ton tai (bg-blue-600, text-indigo-500...)
        applyBrandTheme(settings.primaryColor || DEFAULT_BRAND_COLOR);

        applyThemeToDocument(settings.theme || "light");

        if (settings.theme === "system") {
            const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
            const handleChange = () => applyThemeToDocument("system");
            mediaQuery.addEventListener("change", handleChange);
            return () => mediaQuery.removeEventListener("change", handleChange);
        }
    }, [settings.title, settings.primaryColor, settings.theme]);

    return (
        <SystemSettingsContext.Provider
            value={{ settings, loading, refreshSettings, updateLocalSettings }}
        >
            {children}
        </SystemSettingsContext.Provider>
    );
}

export function useSystemSettings() {
    return useContext(SystemSettingsContext);
}
