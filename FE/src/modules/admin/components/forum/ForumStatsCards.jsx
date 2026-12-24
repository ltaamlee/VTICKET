import {
    EyeOff,
    FileText,
    Heart,
    MessageSquare,
    ShieldAlert,
} from "lucide-react";
import StatCard from "../../../../components/common/stats/StatCard";
import StatsGrid from "../../../../components/common/stats/StatsGrid";

const statItems = [
    {
        key: "totalPosts",
        getValue: (stats) => stats?.posts?.total ?? 0,
        label: "Tổng bài viết",
        icon: FileText,
        bg: "bg-white",
        iconBg: "bg-navy-600",
    },
    {
        key: "hiddenPosts",
        getValue: (stats) => stats?.posts?.hidden ?? 0,
        label: "Bài viết đang ẩn",
        icon: EyeOff,
        bg: "bg-white",
        iconBg: "bg-amber-500",
    },
    {
        key: "totalComments",
        getValue: (stats) => stats?.comments?.total ?? 0,
        label: "Tổng bình luận",
        icon: MessageSquare,
        bg: "bg-white",
        iconBg: "bg-green-600",
    },
    {
        key: "hiddenComments",
        getValue: (stats) => stats?.comments?.hidden ?? 0,
        label: "Bình luận đang ẩn",
        icon: ShieldAlert,
        bg: "bg-white",
        iconBg: "bg-orange-500",
    },
    {
        key: "totalReactions",
        getValue: (stats) => stats?.totalReactions ?? 0,
        label: "Lượt cảm xúc",
        icon: Heart,
        bg: "bg-white",
        iconBg: "bg-rose-500",
    },
];

export default function ForumStatsCards({ stats = null, loading = false }) {
    return (
        <StatsGrid columns={5}>
            {statItems.map((item) => (
                <StatCard
                    key={item.key}
                    label={item.label}
                    value={item.getValue(stats)}
                    icon={item.icon}
                    bg={item.bg}
                    iconBg={item.iconBg}
                    loading={loading}
                />
            ))}
        </StatsGrid>
    );
}

