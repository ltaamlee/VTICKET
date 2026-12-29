import RevenueReportView from "../../revenue/RevenueReportView";
import { exportRevenueReport, getRevenueReport } from "../services/revenueService";

export default function RevenueManagementPage() {
    return (
        <RevenueReportView
            title="Doanh thu"
            load={getRevenueReport}
            exportFile={exportRevenueReport}
            showOrganizerBreakdown
        />
    );
}
