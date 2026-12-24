import { FileText, Clock, CheckCircle2, XCircle } from "lucide-react";
import StatCard from "../../../../components/common/stats/StatCard";
import StatsGrid from "../../../../components/common/stats/StatsGrid";

export default function OrganizerRequestStats({ stats, loading }) {
    return (
        <StatsGrid columns={4} gap="gap-4">
            <StatCard
                label="Tổng số đơn"
                value={stats.total}
                icon={FileText}
                bg="bg-white"
                iconBg="bg-navy-600"
                loading={loading}
            />
            <StatCard
                label="Chờ xét duyệt"
                value={stats.pending}
                icon={Clock}
                bg="bg-white"
                iconBg="bg-amber-500"
                loading={loading}
            />
            <StatCard
                label="Đã phê duyệt"
                value={stats.approved}
                icon={CheckCircle2}
                bg="bg-white"
                iconBg="bg-emerald-600"
                loading={loading}
            />
            <StatCard
                label="Đã từ chối"
                value={stats.rejected}
                icon={XCircle}
                bg="bg-white"
                iconBg="bg-rose-500"
                loading={loading}
            />
        </StatsGrid>
    );
}
