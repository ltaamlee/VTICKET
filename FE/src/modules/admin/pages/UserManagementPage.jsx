import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Users, ClipboardCheck } from "lucide-react";

import Tabs from "../../../components/common/Tabs";
import { usePendingCounts } from "../../../contexts/PendingCountsContext";
import UserAccountsPanel from "../users/components/UserAccountsPanel";
import UserStats from "../users/components/UserStats";
import OrganizerRequestStats from "../organizerRequests/components/OrganizerRequestStats";
import OrganizerRequestsPanel from "./OrganizerRequestsPanel";

const TAB_ACCOUNTS = "accounts";
const TAB_REQUESTS = "requests";
const TAB_IDS = [TAB_ACCOUNTS, TAB_REQUESTS];

function UserPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const tabParam = searchParams.get("tab");
    const activeTab = TAB_IDS.includes(tabParam) ? tabParam : TAB_ACCOUNTS;

    const handleTabChange = (id) => {
        const next = new URLSearchParams(searchParams);
        if (id === TAB_ACCOUNTS) next.delete("tab");
        else next.set("tab", id);
        setSearchParams(next, { replace: true });
    };

    const { counts, refreshPendingCounts } = usePendingCounts();
    const [pendingToSync, setPendingToSync] = useState(null);

    // Thẻ thống kê đơn Ban Tổ Chức được render phía trên tab, dữ liệu do panel bên dưới báo lên.
    const [requestStats, setRequestStats] = useState({
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
        cancelled: 0,
    });
    const [requestStatsLoading, setRequestStatsLoading] = useState(true);

    const handleRequestStatsChange = useCallback(({ stats, loading }) => {
        if (stats) setRequestStats(stats);
        if (typeof loading === "boolean") setRequestStatsLoading(loading);
    }, []);

    // Cập nhật badge ngay khi số đơn chờ thay đổi trong tab xét duyệt.
    // Callback giữ identity ổn định để panel không tải lại stats vòng lặp.
    const handlePendingChange = useCallback(
        (pending) => {
            setPendingToSync(pending);
        },
        []
    );

    useEffect(() => {
        if (pendingToSync == null || pendingToSync === counts.organizerRequests) return;
        refreshPendingCounts();
        setPendingToSync(null);
    }, [pendingToSync, counts.organizerRequests, refreshPendingCounts]);

    const tabs = [
        { id: TAB_ACCOUNTS, label: "Tài khoản", icon: Users },
        {
            id: TAB_REQUESTS,
            label: "Xét duyệt Ban Tổ Chức",
            icon: ClipboardCheck,
            badge: counts.organizerRequests,
        },
    ];

    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">
                    Quản lý người dùng
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                    Quản lý tài khoản và xét duyệt hồ sơ đăng ký Ban Tổ Chức.
                </p>
            </div>

            {/* Thẻ thống kê nằm TRÊN tab, thay đổi theo tab đang chọn */}
            {activeTab === TAB_ACCOUNTS ? (
                <UserStats />
            ) : (
                <OrganizerRequestStats stats={requestStats} loading={requestStatsLoading} />
            )}

            <Tabs tabs={tabs} activeTab={activeTab} onChange={handleTabChange} />

            {activeTab === TAB_ACCOUNTS ? (
                <UserAccountsPanel />
            ) : (
                <OrganizerRequestsPanel
                    onPendingChange={handlePendingChange}
                    onStatsChange={handleRequestStatsChange}
                />
            )}
        </div>
    );
}

export default UserPage;
