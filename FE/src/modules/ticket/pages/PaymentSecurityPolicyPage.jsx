import { Link } from "react-router-dom";
import Header from "../../../layout/Header";
import Footer from "../../../layout/Footer";

function PaymentSecurityPolicyPage() {
    return (
        <div className="flex min-h-screen flex-col bg-gray-50">
            <Header />

            <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
                <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-10">
                    <div className="border-b border-gray-200 pb-6">
                        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                            CHÍNH SÁCH BẢO MẬT THANH TOÁN
                        </h1>
                        <p className="mt-2 text-sm text-gray-500">
                            Cập nhật lần cuối: 2026 • Áp dụng cho Sàn giao dịch thương mại điện tử VTicket
                        </p>
                    </div>

                    <div className="mt-8 space-y-6 text-sm leading-relaxed text-gray-700 sm:text-base">
                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                1. Cam kết bảo mật
                            </h2>
                            <p className="mt-2">
                                Hệ thống thanh toán trực tuyến trên VTicket được vận hành thông qua <span className="font-semibold text-gray-900">Ví điện tử VTicket</span> và đối tác cổng thanh toán ngân hàng (<span className="font-semibold text-gray-900">SePay</span> — &quot;Đối Tác Cổng Thanh Toán&quot;) đã được cấp phép hoạt động hợp pháp tại Việt Nam. Theo đó, các tiêu chuẩn bảo mật thanh toán tại Sàn thương mại điện tử VTicket đảm bảo tuân thủ theo các tiêu chuẩn bảo mật ngành.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                2. Quy định bảo mật
                            </h2>

                            <div className="mt-3 space-y-4">
                                <div>
                                    <p className="font-semibold text-gray-900">
                                        Chính sách giao dịch thanh toán chuyển khoản ngân hàng và Ví điện tử đảm bảo tuân thủ các tiêu chuẩn bảo mật của các Đối Tác Cổng Thanh Toán gồm:
                                    </p>
                                    <ul className="mt-2 list-disc space-y-1.5 pl-5">
                                        <li>
                                            Thông tin tài chính của Khách hàng sẽ được bảo vệ trong suốt quá trình giao dịch bằng giao thức SSL/TLS (Secure Sockets Layer).
                                        </li>
                                        <li>
                                            Chứng nhận tiêu chuẩn bảo mật dữ liệu thông tin thanh toán (PCI DSS) và các tiêu chuẩn an toàn thông tin hiện hành.
                                        </li>
                                        <li>
                                            Mật khẩu sử dụng một lần (OTP) được gửi qua email/SMS để đảm bảo việc truy cập tài khoản và xác thực giao dịch an toàn.
                                        </li>
                                        <li>
                                            Các tiêu chuẩn mã hóa dữ liệu hiện đại và chữ ký xác thực giao dịch webhook/IPN.
                                        </li>
                                        <li>
                                            Các nguyên tắc và quy định bảo mật thông tin trong ngành tài chính ngân hàng theo quy định của Ngân hàng Nhà nước Việt Nam.
                                        </li>
                                    </ul>
                                </div>

                                <div>
                                    <p className="font-semibold text-gray-900">
                                        Chính sách bảo mật giao dịch trong thanh toán của Sàn thương mại điện tử VTicket áp dụng với Khách hàng:
                                    </p>
                                    <ul className="mt-2 list-disc space-y-1.5 pl-5">
                                        <li>
                                            Sàn thương mại điện tử VTicket cung cấp tiện ích đối soát giao dịch qua token/mã tham chiếu đã được mã hóa bởi Đối Tác Cổng Thanh Toán cung cấp cho VTicket. VTicket không trực tiếp lưu trữ thông tin thẻ hoặc thông tin đăng nhập ngân hàng của Khách hàng. Việc bảo mật thông tin thanh toán của Khách hàng được thực hiện bởi Đối Tác Cổng Thanh Toán đã được cấp phép.
                                        </li>
                                        <li>
                                            Đối với giao dịch qua cổng thanh toán: thông tin nhạy cảm có khả năng sử dụng để xác lập giao dịch ngân hàng không được lưu trên hệ thống của Sàn thương mại điện tử VTicket mà do Đối Tác Cổng Thanh Toán lưu trữ và bảo mật.
                                        </li>
                                        <li>
                                            Đối với giao dịch chuyển khoản ngân hàng (SePay) và Ví điện tử VTicket, Sàn thương mại điện tử VTicket chỉ lưu trữ mã đơn hàng, mã giao dịch, số tiền, thời gian giao dịch và tên ngân hàng (nếu có) phục vụ đối soát và hỗ trợ Khách hàng.
                                        </li>
                                    </ul>
                                </div>
                            </div>

                            <p className="mt-4">
                                Sàn thương mại điện tử VTicket cam kết đảm bảo thực hiện nghiêm túc các biện pháp bảo mật cần thiết cho mọi hoạt động thanh toán thực hiện trên Sàn thương mại điện tử VTicket.
                            </p>
                        </section>

                        <section className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
                            <p>
                                Nếu phát hiện giao dịch bất thường hoặc cần hỗ trợ đối soát thanh toán, vui lòng liên hệ{" "}
                                <a href="mailto:support@vticket.vn" className="font-semibold text-gray-900 hover:underline">
                                    support@vticket.vn
                                </a>{" "}
                                hoặc hotline <span className="font-semibold text-gray-900">1900 6868</span>.
                            </p>
                        </section>
                    </div>

                    <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-6">
                        <Link
                            to="/privacy-policy"
                            className="inline-flex items-center text-sm font-semibold text-gray-900 hover:underline"
                        >
                            ← Chính sách bảo mật thông tin
                        </Link>
                        <Link
                            to="/ticket-policy"
                            className="inline-flex items-center text-sm font-semibold text-gray-900 hover:underline"
                        >
                            Chính sách mua vé →
                        </Link>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}

export default PaymentSecurityPolicyPage;

