import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getPendingCounts } from "../modules/admin/services/dashboardService";

const EMPTY_COUNTS = {
    organizerRequests: 0,
    events: 0,
    withdrawals: 0,
    supportTickets: 0,
};

const PendingCountsContext = createContext({
    counts: EMPTY_COUNTS,
    refreshPendingCounts: async () => {},
});

export function PendingCountsProvider({ children }) {
    const [counts, setCounts] = useState(EMPTY_COUNTS);

    const refreshPendingCounts = useCallback(async () => {
        try {
            const response = await getPendingCounts();
            setCounts({ ...EMPTY_COUNTS, ...(response?.data || {}) });
        } catch {
            // Không chặn UI khi chưa lấy được số liệu
        }
    }, []);

    useEffect(() => {
        refreshPendingCounts();
    }, [refreshPendingCounts]);

    return (
        <PendingCountsContext.Provider value={{ counts, refreshPendingCounts }}>
            {children}
        </PendingCountsContext.Provider>
    );
}

export function usePendingCounts() {
    return useContext(PendingCountsContext);
}
