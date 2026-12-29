import OrderManagementView from "../../../components/common/order/OrderManagementView";
import { getEvents } from "../services/eventService";
import { getOrganizerOrderDetail, getOrganizerOrders } from "../services/orderService";

function OrganizerOrderManagementPage() {
    return (
        <OrderManagementView
            title="Quản lý đơn hàng"
            listOrders={getOrganizerOrders}
            getOrderDetail={getOrganizerOrderDetail}
            loadEvents={() => getEvents({ page: 1, pageSize: 100 })}
        />
    );
}

export default OrganizerOrderManagementPage;
