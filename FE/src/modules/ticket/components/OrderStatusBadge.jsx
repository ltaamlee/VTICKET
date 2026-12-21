import { StatusBadge } from "../../../components/common/badge/Badge";
import { ORDER_STATUS_META } from "../../../constants/orderStatus";

export { ORDER_STATUS_META };

export default function OrderStatusBadge({ status }) {
    return (
        <StatusBadge
            status={status}
            meta={ORDER_STATUS_META}
            variant="outline"
            size="md"
        />
    );
}
