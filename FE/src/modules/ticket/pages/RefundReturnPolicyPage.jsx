import { Link } from "react-router-dom";
import Header from "../../../layout/Header";
import Footer from "../../../layout/Footer";

function RefundReturnPolicyPage() {
    return (
        <div className="flex min-h-screen flex-col bg-gray-50">
            <Header />

            <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
                <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-10">
                    <div className="border-b border-gray-200 pb-6">
                        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                            CHÍNH SÁCH KIỂM HÀNG, ĐỔI TRẢ, HOÀN TIỀN VÀ BẢO HÀNH
                        </h1>
                        <p className="mt-2 text-sm text-gray-500">
                            Cập nhật lần cuối: 2026 • Áp dụng cho Sàn giao dịch thương mại điện tử VTicket
                        </p>
                    </div>

                    <div className="mt-8 space-y-6 text-sm leading-relaxed text-gray-700 sm:text-base">
                        <section>
                            <p>
                                Tại VTicket, chúng tôi trân trọng sự tin tưởng của Khách hàng khi đặt mua để sử dụng dịch vụ trên Sàn thương mại điện tử VTicket. Chính sách hậu mãi ở VTicket được xây dựng dựa trên cam kết bảo vệ quyền lợi người tiêu dùng để quý Khách hàng có thể yên tâm mua sắm và trải nghiệm dịch vụ.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                1. Chính sách kiểm hàng
                            </h2>
                            <p className="mt-2">
                                VTicket sẽ gửi vé đến Khách hàng sau khi đặt vé và thanh toán thành công như sau:
                            </p>
                            <ul className="mt-2 list-disc space-y-1.5 pl-5">
                                <li>
                                    Vé được mua trên VTicket sẽ được thể hiện dưới hình thức Vé điện tử (kèm mã vé và mã QR check-in) và sẽ được gửi đến Khách hàng (người mua) qua email. Khách hàng có thể kiểm tra trực tiếp thông tin về vé tại mục{" "}
                                    <Link to="/my-tickets" className="font-semibold text-gray-900 hover:underline">
                                        Vé của tôi
                                    </Link>{" "}
                                    trong tài khoản cá nhân trên website VTicket.
                                </li>
                                <li>
                                    Khách hàng có quyền kiểm tra đầy đủ thông tin đơn hàng, tên sự kiện, thời gian, hạng vé, số lượng và mã QR ngay khi nhận vé. Nếu phát hiện sai sót do lỗi hệ thống, vui lòng liên hệ ngay với VTicket để được hỗ trợ kịp thời.
                                </li>
                            </ul>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                2. Chính sách đổi trả
                            </h2>
                            <p className="mt-2">
                                Chính sách đổi trả, hoàn tiền sẽ được quy định bởi Ban tổ chức sự kiện cho mỗi sự kiện cụ thể. Trường hợp sự kiện gặp sự cố dời ngày tổ chức hoặc sự kiện bị hủy mà do lý do từ Nhà tổ chức sự kiện, Khách hàng có thể yêu cầu hoàn trả vé và hoàn tiền. Việc hoàn trả vé và hoàn tiền sẽ do Nhà tổ chức sự kiện quyết định.
                            </p>
                            <p className="mt-2">
                                Ngoài ra, đối với các sự kiện cho phép bán lại vé, Khách hàng có thể sử dụng tính năng{" "}
                                <Link to="/resales" className="font-semibold text-gray-900 hover:underline">
                                    Bán lại vé
                                </Link>{" "}
                                trên VTicket để chuyển nhượng vé hợp lệ cho người dùng khác theo đúng quy định của hệ thống.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                3. Chính sách hoàn tiền và bảo hành
                            </h2>
                            <p className="mt-2">
                                Sàn giao dịch TMĐT VTicket chỉ tiến hành bảo hành, hỗ trợ người dùng trong trường hợp Thành viên là Nhà tổ chức không tiến hành tạo được gian hàng/sự kiện, đăng bán vé các sự kiện hoặc phát sinh sự cố kỹ thuật trong quá trình phát hành vé điện tử trên hệ thống. Đối với vé chương trình, sự kiện sẽ do Nhà tổ chức sự kiện quy định các điều khoản liên quan đến bảo hành, hướng dẫn sử dụng cho Người tham gia sự kiện.
                            </p>
                        </section>

                        <section className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
                            <p>
                                Mọi yêu cầu hỗ trợ về kiểm vé, đổi trả hoặc hoàn tiền, vui lòng liên hệ{" "}
                                <a href="mailto:support@vticket.vn" className="font-semibold text-gray-900 hover:underline">
                                    support@vticket.vn
                                </a>
                                , hotline <span className="font-semibold text-gray-900">1900 6868</span> hoặc xem thêm{" "}
                                <Link to="/dispute-resolution" className="font-semibold text-gray-900 hover:underline">
                                    Cơ chế giải quyết tranh chấp, khiếu nại
                                </Link>
                                .
                            </p>
                        </section>
                    </div>

                    <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-6">
                        <Link
                            to="/events"
                            className="inline-flex items-center text-sm font-semibold text-gray-900 hover:underline"
                        >
                            ← Khám phá sự kiện
                        </Link>
                        <Link
                            to="/dispute-resolution"
                            className="inline-flex items-center text-sm font-semibold text-gray-900 hover:underline"
                        >
                            Cơ chế giải quyết tranh chấp, khiếu nại →
                        </Link>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}

export default RefundReturnPolicyPage;

