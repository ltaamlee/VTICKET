import { Outlet, useNavigate } from "react-router-dom";
import { useState } from "react";

import { useAuth } from "../../contexts/AuthContext";
import SideMenu from "../components/SideMenu";
import PanelHeader from "../components/PanelHeader";

function OrganizerLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const navigate = useNavigate();
    const { logout } = useAuth();

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    return (
        <div className="min-h-screen bg-[#f6f8fc]">
            <SideMenu
                variant="organizer"
                sidebarOpen={sidebarOpen}
                setSidebarOpen={setSidebarOpen}
                onLogout={handleLogout}
                profilePath="/organizer/profile"
            />

            <div className="min-h-screen lg:ml-[240px]">
                <PanelHeader
                    title="Trang ban tổ chức"
                    subtitle="Quản lý sự kiện VTicket"
                />

                <main className="p-4 sm:p-6 lg:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default OrganizerLayout;
