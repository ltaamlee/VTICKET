/*  
    General Setting: logo, title, email, maintenance
    Pagination - Display
    Setting: số lần đăng nhập tối đa, giới hạn phiên đăng nhập
    Notification: bật/ tắt email, nội dung email mẫu để gửi ticket cho khách hàng
    Payment: Phương thức thanh toán hỗ trợ, phí giao dịch
    Resale: bật/ tắt sàn bán lại vé, giới hạn giá, quyền cấu hình của BTC
    Audit log
 */
import { useState } from "react";
import {
    Settings,
    ShieldCheck,
    Bell,
    CreditCard,
    Repeat2,
} from "lucide-react";

import { useAlert } from "../../../contexts/AlertContext";
import Tabs from "../../../components/common/Tabs";

import General from "../system/General";
import Security from "../system/Security";
import Notification from "../system/Notification";
import PaymentSetting from "../system/PaymentSetting";
import ResaleSetting from "../system/ResaleSetting";

const tabs = [
    { id: "general", label: "Tổng quan", icon: Settings, content: General },
    { id: "security", label: "Bảo mật", icon: ShieldCheck, content: Security },
    { id: "notification", label: "Thông báo", icon: Bell, content: Notification },
    { id: "payment", label: "Thanh toán", icon: CreditCard, content: PaymentSetting },
    { id: "resale", label: "Bán lại vé", icon: Repeat2, content: ResaleSetting },
];

function SystemPage() {
    const [activeTab, setActiveTab] = useState("general");

    const { showAlert } = useAlert();

    const ActiveContent =
        tabs.find((tab) => tab.id === activeTab)?.content;

    const handleAlert = (config) => {
        showAlert({
            variant: config?.variant || "primary",
            title: config?.title,
            message: config?.message,
            duration: config?.duration,
            icon: config?.icon,
        });
    };

    return (

        <div className="space-y-5">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">
                    Quản lý hệ thống
                </h1>
            </div>

            <Tabs
                tabs={tabs}
                defaultTab="general"
                onChange={setActiveTab}
            />

            <div>
                {ActiveContent && <ActiveContent onAlert={handleAlert} />}
            </div>
        </div>
    );
}

export default SystemPage;