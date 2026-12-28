import { Link } from "react-router-dom";
import Header from "../../../layout/Header";
import Footer from "../../../layout/Footer";

function DisputeResolutionPage() {
    return (
        <div className="flex min-h-screen flex-col bg-gray-50">
            <Header />

            <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
                <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-10">
                    <div className="border-b border-gray-200 pb-6">
                        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                            CƠ CHẾ GIẢI QUYẾT TRANH CHẤP, KHIẾU NẠI TRÊN SÀN GIAO DỊCH THƯƠNG MẠI ĐIỆN TỬ VTICKET
                        </h1>
                    </div>

                    <div className="mt-8 space-y-6 text-sm leading-relaxed text-gray-700 sm:text-base">
                        <section>
                            <p>
                                VTicket có trách nhiệm tiếp nhận tranh chấp, khiếu nại và hỗ trợ Người tham gia sự kiện giải quyết các khiếu nại liên quan đến chất lượng vé, sự kiện hoặc dịch vụ được cung cấp tại STMĐT VTicket.
                            </p>
                            <p className="mt-2">
                                Khi phát sinh tranh chấp, STMĐT VTicket đề cao giải pháp thương lượng, hòa giải giữa các bên nhằm duy trì sự tin cậy của khách hàng vào chất lượng dịch vụ của Nhà tổ chức sự kiện được đăng bán trên STMĐT VTicket và thực hiện theo các bước sau:
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                Bước 1: Tiếp nhận khiếu nại
                            </h2>
                            <p className="mt-2">
                                Thành viên Người tham gia sự kiện có quyền gửi khiếu nại thông qua các kênh chính thức của VTicket:
                            </p>
                            <ul className="mt-2 list-disc space-y-1.5 pl-5">
                                <li>
                                    Gửi email tới{" "}
                                    <a href="mailto:support@vticket.vn" className="font-semibold text-gray-900 hover:underline">
                                        support@vticket.vn
                                    </a>{" "}
                                    hoặc gọi số điện thoại Hotline:{" "}
                                    <span className="font-semibold text-gray-900">1900 6868</span>.
                                </li>
                                <li>
                                    Hoặc điền trực tiếp <span className="font-semibold text-gray-900">Form Chăm sóc khách hàng</span> tại tiện ích <span className="font-semibold text-gray-900">Trợ lý Chatbot</span> ở góc dưới bên phải màn hình.
                                </li>
                            </ul>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                Bước 2: Xác minh và xử lý khiếu nại
                            </h2>
                            <p className="mt-2">
                                Bộ phận Chăm Sóc Khách Hàng của VTicket sẽ tiếp nhận các khiếu nại của thành viên Người tham gia sự kiện; căn cứ theo tính chất và mức độ của khiếu nại, VTicket sẽ có những biện pháp cụ thể hỗ trợ để giải quyết tranh chấp đó.
                            </p>
                            <p className="mt-2">
                                Trên cơ sở khiếu nại của Người tham gia sự kiện đối với Nhà tổ chức sự kiện, Nhà tổ chức sự kiện cần có trách nhiệm cung cấp văn bản, giấy tờ chứng thực thông tin liên quan đến sự việc đang gây mâu thuẫn cho khách hàng. Nếu có cơ sở chứng minh lỗi thuộc về Nhà tổ chức sự kiện: VTicket sẽ có biện pháp cảnh cáo, khóa tài khoản hoặc chuyển cho cơ quan pháp luật có thẩm quyền tùy theo mức độ của sai phạm. VTicket sẽ chấm dứt và gỡ bỏ toàn bộ tin bài về sự kiện, dịch vụ của Nhà tổ chức sự kiện đó trên VTicket đồng thời yêu cầu Nhà tổ chức sự kiện bồi hoàn cho khách hàng thỏa đáng trên cơ sở thỏa thuận với khách hàng.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                Bước 3: Giải quyết tại cơ quan có thẩm quyền
                            </h2>
                            <p className="mt-2">
                                Nếu thông qua hình thức thỏa thuận mà vẫn không thể giải quyết được mâu thuẫn phát sinh từ giao dịch giữa 2 bên Người tham gia sự kiện và Nhà tổ chức sự kiện, thì một trong 2 bên Người tham gia sự kiện và Nhà tổ chức sự kiện sẽ có quyền nhờ đến cơ quan pháp luật có thẩm quyền can thiệp nhằm đảm bảo lợi ích hợp pháp của các bên, nhất là cho khách hàng.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                Thông tin tiếp nhận khiếu nại &amp; Thời gian giải quyết
                            </h2>
                            <div className="mt-2 space-y-1.5 rounded-xl bg-gray-50 p-4 text-sm text-gray-700">
                                <p className="font-semibold text-gray-900">Sàn giao dịch thương mại điện tử VTicket</p>
                                <p>Địa chỉ: TP. Hồ Chí Minh, Việt Nam</p>
                                <p>
                                    Hotline: <span className="font-semibold text-gray-900">1900 6868</span>
                                </p>
                                <p>
                                    Email:{" "}
                                    <a href="mailto:support@vticket.vn" className="font-semibold text-gray-900 hover:underline">
                                        support@vticket.vn
                                    </a>
                                </p>
                                <p>
                                    Kênh trực tuyến: Điền <span className="font-semibold text-gray-900">Form Chăm sóc khách hàng</span> trên Trợ lý Chatbot của website.
                                </p>
                            </div>
                            <p className="mt-3">
                                <span className="font-semibold text-gray-900">Thời gian giải quyết tranh chấp:</span> 7 ngày làm việc. Trong trường hợp vụ việc phức tạp thì thời gian giải quyết tranh chấp khiếu nại có thể dài hơn và sẽ được thông báo cụ thể cho người khiếu nại và người bị khiếu nại thời gian giải quyết cụ thể được biết.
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
                            to="/terms-of-use"
                            className="inline-flex items-center text-sm font-semibold text-gray-900 hover:underline"
                        >
                            Xem Điều khoản sử dụng →
                        </Link>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}

export default DisputeResolutionPage;

