import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";

import ProtectedRoute from "../routes/ProtectedRoute";
import HomePage from "../modules/home/pages/HomePage";
import CompleteProfileModal from "../modules/profile/components/CompleteProfileModal";

/**
 * Tách mã theo route: mỗi trang được tải lúc truy cập (dynamic import) thay vì
 * nạp toàn bộ trong gói ban đầu. Trang chủ giữ eager để lần tải đầu nhanh.
 */
const load = (factory) => lazy(factory);

const LoginPage = load(() => import("../modules/auth/pages/LoginPage"));
const RegisterPage = load(() => import("../modules/auth/pages/RegisterPage"));
const ForgotPasswordPage = load(() => import("../modules/auth/pages/ForgotPasswordPage"));
const VerifyOtpPage = load(() => import("../modules/auth/pages/VerifyOtpPage"));
const PrivacyPolicyPage = load(() => import("../modules/auth/pages/PrivacyPolicyPage"));
const TermsOfUsePage = load(() => import("../modules/ticket/pages/TermsOfUsePage"));
const TicketPolicyPage = load(() => import("../modules/ticket/pages/TicketPolicyPage"));
const DisputeResolutionPage = load(() => import("../modules/ticket/pages/DisputeResolutionPage"));
const RefundReturnPolicyPage = load(() => import("../modules/ticket/pages/RefundReturnPolicyPage"));
const PaymentSecurityPolicyPage = load(() => import("../modules/ticket/pages/PaymentSecurityPolicyPage"));
const OrganizerTermsPage = load(() => import("../modules/organizer/pages/OrganizerTermsPage"));

const Page403 = load(() => import("../modules/errors/403"));
const Page404 = load(() => import("../modules/errors/404"));

// Layout
const AdminLayout = load(() => import("../layout/admin/AdminLayout"));
const OrganizerLayout = load(() => import("../layout/organizer/OrganizerLayout"));
const AccountLayout = load(() => import("../layout/AccountLayout"));

// Admin
const AdminDashboardPage = load(() => import("../modules/admin/pages/DashboardPage"));
const UserPage = load(() => import("../modules/admin/pages/UserManagementPage"));
const CategoryPage = load(() => import("../modules/admin/pages/CategoryManagementPage"));
const AdminEventPage = load(() => import("../modules/admin/pages/EventManagementPage"));
const ForumManagement = load(() => import("../modules/admin/pages/ForumManagement"));
const SystemPage = load(() => import("../modules/admin/pages/SystemManagementPage"));
const WithdrawManagementPage = load(() => import("../modules/admin/pages/WithdrawManagementPage"));
const SupportManagementPage = load(() => import("../modules/admin/pages/SupportManagementPage"));
const AdminResalePage = load(() => import("../modules/admin/pages/ResaleManagementPage"));
const AdminOrderPage = load(() => import("../modules/admin/pages/OrderManagementPage"));
const AdminRevenuePage = load(() => import("../modules/admin/pages/RevenueManagementPage"));

// Ví
const WalletPage = load(() => import("../modules/wallet/pages/WalletPage"));

// Người dùng
const ProfilePage = load(() => import("../modules/profile/pages/ProfilePage"));
const OrganizerRegisterPage = load(() => import("../modules/organizer/pages/OrganizerRegisterPage"));
const MyTicketsPage = load(() => import("../modules/ticket/pages/MyTicketsPage"));
const OrderPage = load(() => import("../modules/ticket/pages/OrderPage"));
const OrderSuccessPage = load(() => import("../modules/ticket/pages/OrderSuccessPage"));
const EventListPage = load(() => import("../modules/event/pages/EventListPage"));
const EventDetailPage = load(() => import("../modules/event/pages/EventDetailPage"));
const ForumListPage = load(() => import("../modules/forum/pages/ForumListPage"));
const PostDetailPage = load(() => import("../modules/forum/pages/PostDetailPage"));

// Bán lại vé
const ResalePage = load(() => import("../modules/resale/pages/ResalePage"));
const ResaleTicketsPage = load(() => import("../modules/resale/pages/ResaleTicketsPage"));
const ResaleOrderPage = load(() => import("../modules/resale/pages/ResaleOrderPage"));
const ResaleDetailPage = load(() => import("../modules/resale/pages/ResaleDetailPage"));
// Ban tổ chức
const OrganizerEventPage = load(() => import("../modules/organizer/pages/EventManagementPage"));
const OrganizerDashboardPage = load(() => import("../modules/organizer/pages/DashboardPage"));
const OrganizerTicketPage = load(() => import("../modules/organizer/pages/TicketWorkspacePage"));
const OrganizerResalePage = load(() => import("../modules/organizer/pages/ResaleManagementPage"));
const OrganizerOrderPage = load(() => import("../modules/organizer/pages/OrderManagementPage"));
const SeatMapEditorPage = load(() => import("../modules/organizer/pages/SeatMapEditorPage"));
const OrganizerRevenuePage = load(() => import("../modules/organizer/pages/RevenuePage"));

function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-200 border-t-blue-600" />
    </div>
  );
}

function ResaleEntryRoute() {
  const { id } = useParams();
  const isListingId = /^[0-9a-fA-F]{24}$/.test(id || "");
  return isListingId ? <ResaleDetailPage /> : <ResaleTicketsPage />;
}

function AppRoutes() {
  return (
    <BrowserRouter>
      <CompleteProfileModal />
      <Suspense>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/events" element={<EventListPage />} />
          <Route path="/events/:idOrSlug" element={<EventDetailPage />} />
          <Route path="/forum" element={<ForumListPage />} />
          <Route path="/forum/:id" element={<PostDetailPage />} />
          <Route path="/events/:idOrSlug" element={<EventDetailPage key="event-detail" />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/verify-otp" element={<VerifyOtpPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms-of-use" element={<TermsOfUsePage />} />
          <Route path="/ticket-policy" element={<TicketPolicyPage />} />
          <Route path="/dispute-resolution" element={<DisputeResolutionPage />} />
          <Route path="/refund-policy" element={<RefundReturnPolicyPage />} />
          <Route path="/payment-security-policy" element={<PaymentSecurityPolicyPage />} />
          <Route path="/organizer-terms" element={<OrganizerTermsPage />} />

          <Route path="/403" element={<Page403 />} />
          <Route path="/404" element={<Page404 />} />

          {/* Resale (bán lại vé) */}
          <Route path="/resales" element={<ResalePage />} />
          {/* Phải đặt trước "/resales/:id" để không bị route động nuốt mất */}
          <Route path="/resales/orders/:orderId" element={<ResaleOrderPage />} />
          <Route path="/resales/:id" element={<ResaleEntryRoute />} />

          {/* Customer account and ticket routes */}
          <Route element={<ProtectedRoute allowedRoles={["USER"]} />}>
            <Route path="/orders/:id" element={<OrderPage />} />
            <Route path="/orders/:id/success" element={<OrderSuccessPage />} />
            <Route path="/organizer/register" element={<OrganizerRegisterPage />} />
            <Route path="/events/:idOrSlug/booking" element={<EventDetailPage key="event-booking" booking />} />

            {/* Khu vực tài khoản khách hàng (layout Ticketbox-style) */}
            <Route element={<AccountLayout />}>
              <Route path="/my-tickets" element={<MyTicketsPage />} />
              <Route path="/my-resales" element={<Navigate to="/my-tickets?tab=selling" replace />} />
              <Route path="/wallet" element={<WalletPage />} />
              {/* Trang ngân hàng đã gộp vào Ví; giữ redirect cho link cũ. */}
              <Route path="/wallet/bank-accounts" element={<Navigate to="/wallet" replace />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="users" element={<UserPage />} />
              <Route path="categories" element={<CategoryPage />} />
              <Route path="system" element={<SystemPage />} />

              <Route path="organizer-requests" element={<Navigate to="/admin/users?tab=requests" replace />} />
              <Route path="events" element={<AdminEventPage />} />
              <Route path="orders" element={<AdminOrderPage />} />
              <Route path="revenue" element={<AdminRevenuePage />} />
              <Route path="resales" element={<AdminResalePage />} />
              <Route path="forum" element={<ForumManagement />} />

              <Route path="wallet" element={<Navigate to="/admin/withdrawals" replace />} />
              <Route path="withdrawals" element={<WithdrawManagementPage />} />
              <Route path="wallet-transactions" element={<Navigate to="/admin/withdrawals" replace />} />
              <Route path="support" element={<SupportManagementPage />} />
              <Route path="profile" element={<ProfilePage embedded />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["ORGANIZER"]} />}>
            <Route path="/organizer" element={<OrganizerLayout />}>
              <Route index element={<OrganizerDashboardPage />} />
              <Route path="dashboard" element={<OrganizerDashboardPage />} />
              <Route path="events" element={<OrganizerEventPage />} />
              <Route path="orders" element={<OrganizerOrderPage />} />
              <Route path="revenue" element={<OrganizerRevenuePage />} />
              <Route path="tickets" element={<OrganizerTicketPage />} />
              <Route path="resales" element={<OrganizerResalePage />} />
              <Route path="check-in" element={<Navigate to="/organizer/tickets?tab=check-in" replace />} />
              <Route path="wallet" element={<WalletPage />} />
              <Route path="bank-accounts" element={<Navigate to="/organizer/wallet" replace />} />
              <Route path="profile" element={<ProfilePage embedded />} />
            </Route>
            <Route path="/organizer/seat-maps/new" element={<SeatMapEditorPage />} />
            <Route path="/organizer/seat-maps/:seatMapId/edit" element={<SeatMapEditorPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default AppRoutes;
