/*  
    General Setting: logo, title, email, maintenance
    Pagination - Display
    Setting: số lần đăng nhập tối đa, giới hạn phiên đăng nhập
    Notification: bật/ tắt email, nội dung email mẫu để gửi ticket cho khách hàng
    Payment: Phương thức thanh toán hỗ trợ, phí giao dịch
    Audit log
 */
import { useState } from "react";
import { Settings, ShieldCheck, Bell, CreditCard } from "lucide-react";

import { useAlert } from "../../../contexts/AlertContext";
import Tabs from "../../../components/common/Tabs";
import PageHeader from "../../../components/common/PageHeader";

import General from "../system/General";
import Security from "../system/Security";
import Notification from "../system/Notification";
import PaymentSetting from "../system/PaymentSetting";

const tabs = [
    { id: "general", label: "Tổng quan", icon: Settings, content: General },
    { id: "security", label: "Bảo mật", icon: ShieldCheck, content: Security },
    { id: "notification", label: "Thông báo", icon: Bell, content: Notification },
    { id: "payment", label: "Thanh toán", icon: CreditCard, content: PaymentSetting },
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
            <PageHeader
                title="Quản lý hệ thống"
                description="Cấu hình thông tin chung, bảo mật, thông báo, thanh toán và nhật ký hệ thống."
            />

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