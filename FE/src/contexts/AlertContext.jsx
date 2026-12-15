import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useRef,
    useState,
} from "react";

import { Alert } from "../components/common/Arlet";

const DEFAULT_DURATIONS = {
    success: 3000,
    error: 5000,
    warning: 5000,
    info: 4000,
    primary: 4000,
};

const AlertContext = createContext({
    showAlert: () => {},
    notifySuccess: () => {},
    notifyError: () => {},
    notifyInfo: () => {},
    dismissAlert: () => {},
});

const normalize = (variantOrConfig, message, options = {}) => {
    if (variantOrConfig && typeof variantOrConfig === "object") {
        const { variant = "primary", title, message: msg, duration, icon } =
            variantOrConfig;

        return {
            variant,
            title,
            message: msg ?? "",
            duration:
                duration ?? DEFAULT_DURATIONS[variant] ?? DEFAULT_DURATIONS.primary,
            icon,
        };
    }

    const variant = variantOrConfig || "primary";
    const { title, duration, icon } = options;

    return {
        variant,
        title,
        message: message ?? "",
        duration:
            duration ?? DEFAULT_DURATIONS[variant] ?? DEFAULT_DURATIONS.primary,
        icon,
    };
};

export function AlertProvider({ children }) {
    const [alerts, setAlerts] = useState([]);
    const counterRef = useRef(0);

    const dismissAlert = useCallback((id) => {
        setAlerts((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const showAlert = useCallback((variantOrConfig, message, options = {}) => {
        const config = normalize(variantOrConfig, message, options);

        counterRef.current += 1;
        const id = counterRef.current;

        setAlerts((prev) => [...prev, { id, ...config }]);

        return id;
    }, []);

    const notifySuccess = useCallback(
        (message, options = {}) => showAlert("success", message, options),
        [showAlert]
    );

    const notifyError = useCallback(
        (message, options = {}) => showAlert("error", message, options),
        [showAlert]
    );

    const notifyInfo = useCallback(
        (message, options = {}) => showAlert("info", message, options),
        [showAlert]
    );

    const value = useMemo(
        () => ({
            showAlert,
            notifySuccess,
            notifyError,
            notifyInfo,
            dismissAlert,
        }),
        [showAlert, notifySuccess, notifyError, notifyInfo, dismissAlert]
    );

    return (
        <AlertContext.Provider value={value}>
            {children}

            <div className="pointer-events-none fixed right-5 top-5 z-[9999] flex w-[calc(100%-2.5rem)] max-w-sm flex-col gap-3">
                {alerts.map((item) => (
                    <div key={item.id} className="pointer-events-auto">
                        <Alert
                            variant={item.variant}
                            title={item.title}
                            icon={item.icon}
                            duration={item.duration}
                            onClose={() => dismissAlert(item.id)}
                            className="shadow-lg"
                        >
                            {item.message}
                        </Alert>
                    </div>
                ))}
            </div>
        </AlertContext.Provider>
    );
}

export function useAlert() {
    return useContext(AlertContext);
}
