import { useState, useEffect } from "react";
import { Users, UserCheck, Building2 } from "lucide-react";
import { getUserStats } from "../../services/userService";
import StatCard from "../../../../components/common/stats/StatCard";
import StatsGrid from "../../../../components/common/stats/StatsGrid";

function UserStats() {
    const [stats, setStats] = useState({
        totalUsers: 0,
        customerCount: 0,
        organizerCount: 0,
    });

    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchStats() {
            try {
                const response = await getUserStats();
                setStats({
                    totalUsers: response.data.totalUsers,
                    customerCount: response.data.customerCount,
                    organizerCount: response.data.orgranizerCount,
                });
            } catch (error) {
                console.error("Lỗi thống kê tài khoản: ", error);
            } finally {
                setLoading(false);
            }
        }

        fetchStats();
    }, []);

    return (
        <StatsGrid columns={3} gap="gap-4" className="mb-6">
            <StatCard
                label="Tổng tài khoản"
                value={stats.totalUsers}
                icon={Users}
                bg="bg-white"
                iconBg="bg-navy-600"
                loading={loading}
            />
            <StatCard
                label="Khách hàng"
                value={stats.customerCount}
                icon={UserCheck}
                bg="bg-white"
                iconBg="bg-emerald-600"
                loading={loading}
            />
            <StatCard
                label="Nhà tổ chức"
                value={stats.organizerCount}
                icon={Building2}
                bg="bg-white"
                iconBg="bg-indigo-600"
                loading={loading}
            />
        </StatsGrid>
    );
}

export default UserStats;
