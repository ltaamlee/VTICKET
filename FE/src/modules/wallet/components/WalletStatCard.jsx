import { StatusBadge } from "../../../components/common/badge/Badge";

/**
 * Badge trạng thái yêu cầu rút tiền.
 * (Card thống kê ví dùng chung `StatCard` ở components/common/stats/StatCard.)
 */
export function WithdrawStatusBadge({ status, meta }) {
    return (
        <StatusBadge
            status={status}
            meta={meta}
            variant="outline"
            fallbackLabel={status}
        />
    );
}
