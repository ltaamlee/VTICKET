import OrderManagementView from "../../../components/common/order/OrderManagementView";
import { getEvents } from "../services/eventService";
import { getAdminOrderDetail, getAdminOrders } from "../services/orderService";

function AdminOrderManagementPage() {
    return (
        <OrderManagementView
            title="Quản lý đơn hàng"
            description="Tất cả đơn hàng trên hệ thống. Trạng thái đơn, thanh toán và vé được kiểm tra độc lập."
            listOrders={getAdminOrders}
            getOrderDetail={getAdminOrderDetail}
            loadEvents={() => getEvents({ page: 1, pageSize: 100 })}
        />
    );
}

export default AdminOrderManagementPage;
