import { Link } from "react-router-dom";
import Header from "../../../layout/Header";
import Footer from "../../../layout/Footer";

function TicketPolicyPage() {
    return (
        <div className="flex min-h-screen flex-col bg-gray-50">
            <Header />

            <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
                <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-10">
                    <div className="border-b border-gray-200 pb-6">
                        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                            Chính sách mua vé
                        </h1>
                    </div>

                    <div className="mt-8 space-y-6 text-sm leading-relaxed text-gray-700 sm:text-base">
                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                1. Đặt giữ chỗ và thời hạn thanh toán
                            </h2>
                            <ul className="mt-2 list-disc space-y-1.5 pl-5">
                                <li>
                                    Sau khi chọn vé và tạo đơn hàng, hệ thống sẽ tạm giữ vị trí/số lượng vé của bạn trong thời gian đếm ngược hiển thị trên màn hình thanh toán.
                                </li>
                                <li>
                                    Nếu quá thời hạn giữ chỗ mà đơn hàng chưa được thanh toán thành công, đơn hàng sẽ tự động hết hạn và vé được mở bán trở lại.
                                </li>
                                <li>
                                    Vui lòng kiểm tra kỹ tên sự kiện, suất diễn, hạng vé, vị trí ghế và thông tin người nhận vé trước khi xác nhận thanh toán.
                                </li>
                            </ul>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                2. Phương thức thanh toán và phát hành vé
                            </h2>
                            <ul className="mt-2 list-disc space-y-1.5 pl-5">
                                <li>
                                    VTICKET hỗ trợ thanh toán qua chuyển khoản ngân hàng (SePay) và Ví điện tử VTicket tùy theo cấu hình của từng đơn hàng.
                                </li>
                                <li>
                                    Vé điện tử kèm mã vé và mã QR check-in chỉ được phát hành sau khi hệ thống xác nhận giao dịch thanh toán thành công.
                                </li>
                                <li>
                                    Bạn có thể xem lại toàn bộ vé đã mua trong mục{" "}
                                    <Link to="/my-tickets" className="font-semibold text-gray-900 hover:underline">
                                        Vé của tôi
                                    </Link>{" "}
                                    và qua email xác nhận đơn hàng.
                                </li>
                            </ul>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                3. Quy định đổi, hủy, hoàn vé và bán lại vé
                            </h2>
                            <ul className="mt-2 list-disc space-y-1.5 pl-5">
                                <li>
                                    Vé đã thanh toán thành công không hỗ trợ hủy hoặc hoàn tiền tự động, trừ trường hợp sự kiện bị hủy hoặc thay đổi lịch tổ chức theo thông báo chính thức từ Ban tổ chức.
                                </li>
                                <li>
                                    Nếu sự kiện cho phép bán lại vé, bạn có thể đăng bán lại vé hợp lệ thông qua tính năng{" "}
                                    <Link to="/resales" className="font-semibold text-gray-900 hover:underline">
                                        Bán lại vé
                                    </Link>{" "}
                                    trên VTICKET. Khi giao dịch bán lại hoàn tất, vé cũ sẽ bị vô hiệu hóa và mã QR mới sẽ được cấp cho người mua.
                                </li>
                            </ul>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                4. Check-in và sử dụng vé tại sự kiện
                            </h2>
                            <p className="mt-2">
                                Mỗi mã QR vé chỉ có giá trị sử dụng cho một lượt check-in hợp lệ (hoặc theo quy định riêng của Ban tổ chức). Không chia sẻ ảnh chụp mã QR công khai để tránh bị người khác sử dụng trước khi bạn vào cổng.
                            </p>
                        </section>

                        <section className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
                            <p>
                                Nếu giao dịch đã trừ tiền nhưng chưa nhận được vé, vui lòng liên hệ{" "}
                                <a
                                    href="mailto:support@vticket.vn"
                                    className="font-semibold text-gray-900 hover:underline"
                                >
                                    support@vticket.vn
                                </a>{" "}
                                kèm mã đơn hàng để được kiểm tra và hỗ trợ kịp thời.
                            </p>
                        </section>
                    </div>

                    <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-6">
                        <Link
                            to="/terms-of-use"
                            className="inline-flex items-center text-sm font-semibold text-gray-900 hover:underline"
                        >
                            ← Xem Điều khoản sử dụng
                        </Link>
                        <Link
                            to="/events"
                            className="inline-flex items-center text-sm font-semibold text-gray-900 hover:underline"
                        >
                            Khám phá sự kiện →
                        </Link>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}

export default TicketPolicyPage;

