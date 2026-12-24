import {
    CalendarDays,
    Clock,
    CheckCircle,
    XCircle,
    Lock,
} from "lucide-react";

import StatCard from "../../../components/common/stats/StatCard";
import StatsGrid from "../../../components/common/stats/StatsGrid";

const statItems = [
    {
        key: "totalEvents",
        label: "Tổng sự kiện",
        icon: CalendarDays,
        iconBg: "bg-navy-600",
    },
    {
        key: "pendingEvents",
        label: "Chờ duyệt",
        icon: Clock,
        iconBg: "bg-amber-500",
    },
    {
        key: "approvedEvents",
        label: "Đã duyệt",
        icon: CheckCircle,
        iconBg: "bg-emerald-600",
    },
    {
        key: "rejectedEvents",
        label: "Bị từ chối",
        icon: XCircle,
        iconBg: "bg-rose-500",
    },
    {
        key: "suspendedEvents",
        label: "Đang bị khóa",
        icon: Lock,
        iconBg: "bg-orange-500",
    },
];

export default function EventStats({ stats = {}, loading = false }) {
    return (
        <StatsGrid columns={5}>
            {statItems.map((item) => (
                <StatCard
                    key={item.key}
                    label={item.label}
                    value={stats[item.key]}
                    icon={item.icon}
                    bg="bg-white"
                    iconBg={item.iconBg}
                    loading={loading}
                />
            ))}
        </StatsGrid>
    );
}
