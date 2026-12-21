import { Link } from "react-router-dom";
import Header from "../../../layout/Header";
import Footer from "../../../layout/Footer";

function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Header />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-10">
          <div className="border-b border-gray-200 pb-6">
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
              Chính sách bảo mật dữ liệu cá nhân
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Cập nhật lần cuối: 2026 • Áp dụng cho nền tảng đặt vé sự kiện VTICKET
            </p>
          </div>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-gray-700 sm:text-base">
            <section>
              <h2 className="text-lg font-semibold text-gray-900">
                1. Dữ liệu chúng tôi thu thập và mục đích sử dụng
              </h2>
              <p className="mt-2">
                Khi bạn đăng ký tài khoản, đăng nhập và sử dụng dịch vụ trên VTICKET, hệ thống chỉ thu thập các thông tin cần thiết sau:
              </p>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  <span className="font-medium text-gray-900">Họ và tên:</span> Dùng để định danh tài khoản, hiển thị trên vé điện tử và hỗ trợ xác thực khi tham gia sự kiện.
                </li>
                <li>
                  <span className="font-medium text-gray-900">Địa chỉ Email:</span> Dùng để đăng nhập, gửi mã xác thực OTP, gửi vé điện tử, thông báo thay đổi lịch sự kiện và hỗ trợ khôi phục mật khẩu.
                </li>
                <li>
                  <span className="font-medium text-gray-900">Lịch sử đặt vé &amp; giao dịch:</span> Dùng để lưu trữ vé đã mua, kiểm soát check-in tại sự kiện, hỗ trợ đổi/bán lại vé và giải quyết khiếu nại phát sinh.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">
                2. Nơi lưu trữ và biện pháp bảo mật
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  Dữ liệu cá nhân của bạn được lưu trữ trên hệ thống cơ sở dữ liệu bảo mật của VTICKET với cơ chế phân quyền truy cập chặt chẽ.
                </li>
                <li>
                  Mật khẩu tài khoản được mã hóa một chiều (hashing) trước khi lưu trữ; kết nối giữa trình duyệt và máy chủ được bảo vệ bằng giao thức mã hóa (HTTPS/TLS).
                </li>
                <li>
                  VTICKET không bán hoặc chia sẻ dữ liệu cá nhân của bạn cho bên thứ ba phục vụ mục đích thương mại khi chưa có sự đồng ý của bạn (trừ trường hợp cung cấp thông tin vé cho Ban tổ chức sự kiện bạn đã mua vé để thực hiện check-in hoặc theo yêu cầu của cơ quan nhà nước có thẩm quyền).
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">
                3. Quyền của người dùng và cách xóa tài khoản
              </h2>
              <p className="mt-2">
                Theo quy định của Luật Bảo vệ dữ liệu cá nhân, bạn có quyền truy cập, chỉnh sửa thông tin cá nhân, rút lại sự đồng ý hoặc yêu cầu xóa tài khoản và dữ liệu liên quan:
              </p>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  <span className="font-medium text-gray-900">Chỉnh sửa thông tin:</span> Đăng nhập và truy cập mục{" "}
                  <Link to="/profile" className="text-blue-600 hover:underline">
                    Hồ sơ cá nhân
                  </Link>{" "}
                  để cập nhật họ tên hoặc thông tin tài khoản.
                </li>
                <li>
                  <span className="font-medium text-gray-900">Yêu cầu xóa tài khoản / dữ liệu:</span> Gửi email yêu cầu từ địa chỉ email đã đăng ký tới bộ phận hỗ trợ của VTICKET qua địa chỉ{" "}
                  <a
                    href="mailto:support@vticket.vn"
                    className="font-medium text-blue-600 hover:underline"
                  >
                    support@vticket.vn
                  </a>{" "}
                  với tiêu đề <em>&quot;Yêu cầu xóa tài khoản và dữ liệu cá nhân&quot;</em>. Yêu cầu hợp lệ sẽ được tiếp nhận và xử lý theo đúng thời hạn quy định pháp luật.
                </li>
              </ul>
            </section>

            <section className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
              <p>
                Nếu có bất kỳ thắc mắc nào liên quan đến chính sách bảo mật hoặc quyền dữ liệu cá nhân, vui lòng liên hệ{" "}
                <a
                  href="mailto:support@vticket.vn"
                  className="font-medium text-blue-600 hover:underline"
                >
                  support@vticket.vn
                </a>
                .
              </p>
            </section>
          </div>

          <div className="mt-8 border-t border-gray-200 pt-6">
            <Link
              to="/register"
              className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline"
            >
              ← Quay lại trang Đăng ký
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default PrivacyPolicyPage;

