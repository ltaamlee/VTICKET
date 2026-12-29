import { useEffect, useState } from "react";

import RevenueReportView from "../../revenue/RevenueReportView";
import { exportRevenueReport, getRevenueReport } from "../services/dashboardService";
import { getEvents } from "../services/eventService";

export default function OrganizerRevenuePage() {
    const [events, setEvents] = useState([]);

    useEffect(() => {
        let cancelled = false;
        getEvents({ page: 1, pageSize: 100 })
            .then((response) => {
                if (!cancelled) setEvents(response.data?.events || []);
            })
            .catch(() => {
                if (!cancelled) setEvents([]);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <RevenueReportView
            title="Doanh thu sự kiện"
            load={getRevenueReport}
            exportFile={exportRevenueReport}
            eventOptions={events}
        />
    );
}
