import { Link } from "react-router-dom";
import Header from "../../../layout/Header";
import Footer from "../../../layout/Footer";

function TermsOfUsePage() {
    return (
        <div className="flex min-h-screen flex-col bg-gray-50">
            <Header />

            <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
                <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-10">
                    <div className="border-b border-gray-200 pb-6">
                        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                            ĐIỀU KHOẢN SỬ DỤNG ÁP DỤNG CHO KHÁCH HÀNG
                        </h1>
                    </div>

                    <div className="mt-8 space-y-6 text-sm leading-relaxed text-gray-700 sm:text-base">
                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                1. Quy Định Chung
                            </h2>
                            <p className="mt-2">
                                Chào mừng Quý Khách hàng đến với Sàn giao dịch thương mại điện tử VTicket (bao gồm website thương mại điện tử VTicket được đăng ký và hoạt động như một website thương mại điện tử để các thương nhân, tổ chức, cá nhân khác có thể tiến hành toàn bộ quy trình mua bán hàng hóa, dịch vụ trên đó theo hình thức hoạt động là: Website cho phép người tham gia được mở các gian hàng/sự kiện để trưng bày, giới thiệu hàng hóa hoặc dịch vụ và Khách hàng thực hiện mua sắm trên đó). Điều khoản sử dụng này bao gồm các điều khoản (&quot;Điều khoản sử dụng&quot;) mang tính ràng buộc pháp lý giữa Khách hàng (&quot;Khách hàng&quot; hoặc &quot;bạn&quot;) và VTicket, đơn vị sở hữu, điều hành và cung cấp đa dạng các loại hình dịch vụ tùy thuộc vào mức độ yêu cầu của bạn.
                            </p>
                            <p className="mt-2">
                                Trước khi sử dụng dịch vụ của Sàn thương mại điện tử VTicket, Khách hàng cần đọc và chấp thuận điều khoản, điều kiện, quy định, chính sách hoặc thủ tục được quy định trong Điều khoản sử dụng này. Quý khách hàng cam kết và đồng ý rằng: (i) sử dụng dịch vụ của Sàn thương mại điện tử VTicket một cách trung thực trên cơ sở tuân thủ quy định của pháp luật; (ii) đảm bảo bất kỳ thông tin hoặc dữ liệu được đăng tải hoặc tạo ra trên Sàn thương mại điện tử VTicket chính xác và hoàn toàn chịu trách nhiệm đối với thông tin và dữ liệu đó.
                            </p>
                            <p className="mt-2">
                                Nếu như Khách hàng không đồng ý với những điều khoản, điều kiện, quy định, chính sách hoặc thủ tục được nêu ra dưới đây, vui lòng không sử dụng dịch vụ của chúng tôi. Điều khoản sử dụng có thể được sửa đổi theo như quy định tại mục 2 dưới đây.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                2. Sự Sửa Đổi, Bổ Sung Điều Khoản Sử Dụng
                            </h2>
                            <p className="mt-2">
                                VTicket bảo lưu quyền chỉnh sửa, sửa đổi và bổ sung bất kỳ nội dung nào của Điều khoản sử dụng tại bất kỳ thời điểm nào nếu xét thấy cần thiết. Các chỉnh sửa, sửa đổi và bổ sung sẽ có hiệu lực ngay khi được đăng tải trên Sàn thương mại điện tử VTicket. Khách hàng đồng ý rằng sẽ thường xuyên cập nhật các Điều khoản sử dụng và mọi sửa đổi của Điều khoản sử dụng này sẽ cấu thành sự đồng ý và chấp thuận của Khách hàng đối với các sửa đổi này dù rằng đã được cập nhật bởi Khách hàng hay chưa. Khi quý khách truy cập vào Sàn thương mại điện tử VTicket hoặc sử dụng các thông tin, chức năng của VTicket có nghĩa là quý khách đã đọc, hiểu và đồng ý với các Điều khoản sử dụng này cũng như bất kỳ điều khoản nào được chỉnh sửa sau này.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                3. Hướng Dẫn Sử Dụng Dịch Vụ Sàn Thương Mại Điện Tử VTicket
                            </h2>

                            <div className="mt-3 space-y-4">
                                <div>
                                    <h3 className="font-semibold text-gray-900">3.1 Mở tài khoản</h3>
                                    <p className="mt-1.5">
                                        Khi truy cập vào Sàn thương mại điện tử của chúng tôi, Khách hàng phải đảm bảo đủ 18 tuổi, hoặc truy cập dưới sự giám sát của cha mẹ hay người giám hộ hợp pháp. Khách hàng đảm bảo có đầy đủ năng lực hành vi dân sự để thực hiện các giao dịch mua bán hàng hóa theo quy định hiện hành của pháp luật Việt Nam.
                                    </p>
                                    <p className="mt-1.5">
                                        Chúng tôi sẽ cấp một tài khoản (Account) sử dụng để khách hàng có thể mua sắm trên Sàn thương mại điện tử VTicket trong khuôn khổ Điều khoản sử dụng này.
                                    </p>
                                    <p className="mt-1.5">
                                        Quý khách hàng sẽ phải đăng ký tài khoản với thông tin xác thực về bản thân và phải cập nhật nếu có bất kỳ thay đổi nào. Mỗi người truy cập phải có trách nhiệm với mật khẩu, tài khoản và hoạt động của mình trên Sàn thương mại điện tử VTicket. Hơn nữa, quý khách hàng phải thông báo cho chúng tôi biết khi tài khoản bị truy cập trái phép. Chúng tôi không chịu bất kỳ trách nhiệm nào, dù trực tiếp hay gián tiếp, đối với những thiệt hại hoặc mất mát gây ra do quý khách không tuân thủ quy định.
                                    </p>
                                    <p className="mt-1.5">
                                        Nghiêm cấm sử dụng bất kỳ phần nào của website này với mục đích thương mại hoặc nhân danh bất kỳ đối tác thứ ba nào nếu không được chúng tôi cho phép bằng văn bản. Nếu vi phạm bất cứ điều nào trong đây, chúng tôi sẽ hủy tài khoản của khách mà không cần báo trước.
                                    </p>
                                    <p className="mt-1.5">
                                        Trong suốt quá trình đăng ký, quý khách đồng ý nhận email thông báo từ website. Nếu không muốn tiếp tục nhận email quảng cáo, quý khách có thể từ chối bằng cách nhấp vào đường link ở dưới cùng trong mọi email quảng cáo.
                                    </p>
                                </div>

                                <div>
                                    <h3 className="font-semibold text-gray-900">3.2 Vi phạm Điều khoản sử dụng</h3>
                                    <p className="mt-1.5">
                                        Khách hàng có thể bị khóa tài khoản / khóa một phần tính năng của tài khoản trong các trường hợp sau:
                                    </p>
                                    <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
                                        <li>Khi có quyết định hoặc yêu cầu bằng văn bản của cơ quan có thẩm quyền theo quy định của pháp luật.</li>
                                        <li>
                                            Khi VTicket phát hiện khách hàng có hành vi mua hàng không trung thực điển hình như sau:
                                            <ul className="mt-1 list-circle space-y-1 pl-5">
                                                <li>Có các hành vi không trung thực, lừa đảo.</li>
                                                <li>Tạo đơn hàng ảo hoặc đánh giá ảo.</li>
                                                <li>Có dấu hiệu lừa đảo hoặc lạm dụng các mã giảm giá và chương trình khuyến mãi.</li>
                                                <li>Một người dùng tạo nhiều tài khoản để được hưởng nhiều lần đối với một chương trình khuyến mãi của VTicket.</li>
                                                <li>Các trường hợp khác mà hệ thống của VTicket phát hiện được.</li>
                                                <li>Khi VTicket nhận được thông báo từ một trong các ngân hàng, khách hàng khác hoặc đối tác của VTicket về việc không trung thực hoặc có bất kỳ tranh chấp nào liên quan đến tài khoản.</li>
                                                <li>Các trường hợp khác do pháp luật quy định.</li>
                                            </ul>
                                        </li>
                                    </ul>
                                    <p className="mt-1.5 italic">
                                        Tùy từng trường hợp, VTicket sẽ có biện pháp xử lý thích hợp, bao gồm khóa tài khoản mà không cần thông báo trước.
                                    </p>

                                    <p className="mt-2 font-medium text-gray-900">
                                        Tài khoản của khách hàng bị tạm khóa hoặc phong tỏa sẽ chấm dứt việc tạm khóa khi có một trong các điều kiện sau:
                                    </p>
                                    <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
                                        <li>Có văn bản/thông báo từ cơ quan có thẩm quyền về việc tất cả các giao dịch được thực hiện trên tài khoản là hợp pháp hoặc các tranh chấp về Tài Khoản đã được giải quyết hoặc yêu cầu chấm dứt phong tỏa tài khoản.</li>
                                        <li>VTicket, sau khi kiểm tra các giấy tờ/thông tin bạn cung cấp chứng minh việc mua hàng (hóa đơn, hình ảnh sản phẩm đã mua,...), sẽ toàn quyền quyết định chấm dứt hoặc tiếp tục việc tạm khóa/phong tỏa tài khoản.</li>
                                    </ul>

                                    <p className="mt-2 font-medium text-gray-900">
                                        Tài khoản của khách hàng sẽ bị đóng/khóa tài khoản vĩnh viễn khi:
                                    </p>
                                    <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
                                        <li>VTicket không nhận được bất kỳ phản hồi nào trong vòng 30 ngày kể từ khi gửi thông báo giới hạn tài khoản.</li>
                                        <li>Yêu cầu khôi phục tài khoản của quý khách không được chấp thuận bởi VTicket.</li>
                                        <li>Khi tài khoản không hoạt động quá 2 năm.</li>
                                        <li>Các trường hợp khác do pháp luật quy định.</li>
                                    </ul>
                                </div>

                                <div>
                                    <h3 className="font-semibold text-gray-900">
                                        3.3 Xóa tài khoản / dữ liệu cá nhân trên Sàn thương mại điện tử VTicket bởi Khách hàng
                                    </h3>
                                    <p className="mt-1.5">
                                        Khách hàng có toàn quyền quyết định việc ngừng truy cập hoặc ngừng sử dụng dịch vụ trên Sàn thương mại điện tử VTicket. Trong trường hợp Khách hàng muốn xóa tài khoản và dữ liệu cá nhân của mình trên Sàn thương mại điện tử VTicket, Khách hàng vui lòng gửi yêu cầu hoặc nhờ ban quản trị Sàn thương mại điện tử VTicket hỗ trợ bằng cách gọi về hotline:{" "}
                                        <span className="font-semibold text-gray-900">1900 6868</span> hoặc gửi thông tin cần hỗ trợ qua email của ban quản trị:{" "}
                                        <a href="mailto:support@vticket.vn" className="font-semibold text-gray-900 hover:underline">
                                            support@vticket.vn
                                        </a>
                                        .
                                    </p>
                                </div>
                            </div>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                4. Ý Kiến Của Khách Hàng
                            </h2>
                            <p className="mt-2">
                                Tất cả nội dung trang website và ý kiến phê bình của quý Khách hàng đều là tài sản của chúng tôi. Nếu chúng tôi phát hiện bất kỳ thông tin giả mạo nào, chúng tôi sẽ khóa tài khoản của quý khách hàng ngay lập tức hoặc áp dụng các biện pháp khác theo quy định của Pháp Luật Việt Nam.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                5. Đặt hàng và Thanh toán an toàn trên sàn thương mại điện tử VTicket
                            </h2>
                            <div className="mt-3 space-y-4">
                                <div>
                                    <h3 className="font-semibold text-gray-900">
                                        5.1 Quy trình đặt hàng và thanh toán trên Sàn thương mại điện tử VTicket
                                    </h3>
                                    <p className="mt-1.5">
                                        Quý khách có thể đặt hàng và thanh toán (qua Ví điện tử VTicket hoặc chuyển khoản ngân hàng SePay) theo quy trình tại{" "}
                                        <Link to="/ticket-policy" className="font-semibold text-gray-900 hover:underline">
                                            Chính sách mua vé của VTicket
                                        </Link>{" "}
                                        để biết thông tin chi tiết.
                                    </p>
                                    <p className="mt-1.5">
                                        Chúng tôi có quyền từ chối hoặc hủy đơn hàng của quý khách vì bất kỳ lý do gì liên quan đến lỗi kỹ thuật, hệ thống một cách khách quan vào bất kỳ lúc nào.
                                    </p>
                                    <p className="mt-1.5">
                                        Ngoài ra, để đảm bảo tính công bằng cho khách hàng là người tiêu dùng cuối cùng của VTicket, chúng tôi cũng sẽ từ chối các đơn hàng không nhằm mục đích sử dụng cho cá nhân, mua hàng số lượng nhiều hoặc với mục đích mua đi bán lại trái quy định.
                                    </p>
                                    <p className="mt-1.5">
                                        Chúng tôi cam kết sẽ cung cấp thông tin giá cả chính xác nhất cho người tiêu dùng. Tuy nhiên, đôi lúc vẫn có sai sót xảy ra, ví dụ như trường hợp giá không hiển thị chính xác trên trang web hoặc sai giá, tùy theo từng trường hợp chúng tôi sẽ liên hệ hướng dẫn hoặc thông báo về đơn hàng đó cho quý khách. Chúng tôi cũng có quyền từ chối hoặc hủy bỏ bất kỳ đơn hàng nào dù đơn hàng đó đã hay chưa được xác nhận hoặc đã thanh toán.
                                    </p>
                                </div>

                                <div>
                                    <h3 className="font-semibold text-gray-900">
                                        5.2 Chính sách kiểm hàng, đổi trả, hoàn tiền và bảo hành
                                    </h3>
                                    <p className="mt-1.5">
                                        Được thực hiện theo{" "}
                                        <Link to="/ticket-policy" className="font-semibold text-gray-900 hover:underline">
                                            Chính sách mua vé của VTicket
                                        </Link>
                                        .
                                    </p>
                                    <p className="mt-1.5">
                                        Vé đã được mua không được mua bán, trao đổi, thay đổi hoặc hủy bỏ vì bất kỳ lý do nào (ngoại trừ giao dịch qua kênh{" "}
                                        <Link to="/resales" className="font-semibold text-gray-900 hover:underline">
                                            Bán lại vé chính thức
                                        </Link>{" "}
                                        của VTicket đối với các sự kiện cho phép). Khách hàng sẽ nhận được Vé sau khi giao dịch được coi là hoàn thành và nhận được email xác nhận kèm vé điện tử có mã vạch và QR code được gửi từ VTicket đến email cá nhân của bạn.
                                    </p>
                                    <p className="mt-1.5">
                                        Nhà tổ chức sự kiện có quyền yêu cầu Khách hàng cung cấp các thông tin để chứng minh vé hợp lệ bao gồm: Vé, Thông tin đơn hàng của Khách hàng đối với sự kiện của Nhà tổ chức.
                                    </p>
                                    <p className="mt-1.5">
                                        Chúng tôi có quyền tự động hủy bỏ vé mà không cần bồi thường nếu Khách hàng thực hiện hành vi bán lại trái phép, giả mạo hoặc làm nhiều bản sao vé. VTicket sẽ không chịu trách nhiệm đối với các vé được mua tại bất kỳ một nguồn nào khác mà không phải là trên Sàn thương mại điện tử VTicket và VTicket có quyền từ chối cung cấp dịch vụ cho Khách hàng trong trường hợp này. Ngoài ra, VTicket có quyền hạn chế hoặc từ chối quyền mua vé cho bất cứ Khách hàng nào mà chúng tôi xác định được đã vi phạm chính sách của chúng tôi. Chúng tôi không đảm bảo tính xác thực của vé mua từ bất kỳ đại lý bán lẻ bên thứ ba không được ủy quyền (chẳng hạn như các nhà môi giới cá nhân); VTicket chỉ chấp nhận các vé được mua trực tiếp từ website VTicket và các đối tác được ủy quyền để đảm bảo tính xác thực vé.
                                    </p>
                                    <p className="mt-1.5">
                                        Vé được mua trên Sàn thương mại điện tử VTicket sẽ không được sử dụng cho mục đích quảng cáo, khuyến mãi, rút thăm trúng thưởng cho các cuộc thi hoặc, trừ khi văn bản ủy quyền chính thức được đưa ra bởi VTicket, với điều kiện là ngay cả khi có sự đồng ý như vậy là được, bất kỳ việc sử dụng nhãn hiệu VTicket và bất kỳ quyền sở hữu trí tuệ nào đối với tài sản của VTicket cần sự chấp thuận bằng văn bản của chúng tôi.
                                    </p>
                                </div>
                            </div>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                6. Quyền sở hữu trí tuệ
                            </h2>
                            <p className="mt-2">
                                VTicket và/hoặc Công ty Liên Kết VTicket sẽ là chủ sở hữu các quyền, quyền lợi và lợi ích đối với quyền sở hữu trí tuệ của mình trong và đối với tất cả các phiên bản của Sàn thương mại điện tử VTicket và tài liệu liên quan.
                            </p>
                            <p className="mt-2">
                                Khách hàng và Nhà tổ chức thừa nhận và đồng ý rằng dữ liệu cá nhân của khách hàng do VTicket thu thập, sử dụng, tiết lộ, lưu trữ, chuyển giao và/hoặc xử lý dữ liệu cá nhân với sự đồng ý của khách hàng và theo quy định của pháp luật sẽ là thông tin được quản lý độc quyền bởi VTicket.
                            </p>
                            <p className="mt-2">
                                Người dùng cam kết không sử dụng Sở Hữu Trí Tuệ của VTicket khi chưa có sự cho phép trước bằng văn bản của VTicket; không sao chép, dịch, tháo rời, dịch ngược hoặc đảo ngược bất kỳ Sở Hữu Trí Tuệ của VTicket; không tạo hoặc cố gắng tạo mã nguồn từ mã đối tượng của phần mềm hoặc các tài liệu Sở Hữu Trí Tuệ của VTicket; không thay đổi hoặc xóa các thông báo về Sở Hữu Trí Tuệ của VTicket trên Sàn thương mại điện tử VTicket.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                7. Quyền và nghĩa vụ của Khách hàng
                            </h2>
                            <p className="mt-2">
                                Được thực hiện theo{" "}
                                <Link to="/ticket-policy" className="font-semibold text-gray-900 hover:underline">
                                    Chính sách mua vé
                                </Link>{" "}
                                và quy chế hoạt động của Sàn thương mại điện tử VTicket.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                8. Chính sách bảo mật
                            </h2>
                            <div className="mt-3 space-y-3">
                                <div>
                                    <h3 className="font-semibold text-gray-900">8.1 Chính sách bảo mật thông tin</h3>
                                    <p className="mt-1.5">
                                        Bằng cách sử dụng hoặc truy cập vào Sàn thương mại điện tử VTicket, quý khách đồng ý và tuân thủ{" "}
                                        <Link to="/privacy-policy" className="font-semibold text-gray-900 hover:underline">
                                            Chính Sách Bảo Mật Thông Tin
                                        </Link>{" "}
                                        của Sàn thương mại điện tử VTicket bao gồm quyền thu thập, sử dụng, và tiết lộ dữ liệu cá nhân của Khách hàng.
                                    </p>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-900">8.2 Chính sách bảo mật thanh toán</h3>
                                    <p className="mt-1.5">
                                        Được thực hiện theo quy định bảo mật thanh toán của Sàn thương mại điện tử VTicket đối với các giao dịch qua Ví điện tử VTicket và SePay.
                                    </p>
                                </div>
                            </div>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                9. Điều khoản chung
                            </h2>
                            <div className="mt-3 space-y-3">
                                <div>
                                    <h3 className="font-semibold text-gray-900">9.1 Luật điều chỉnh và giải quyết tranh chấp</h3>
                                    <p className="mt-1.5">
                                        Điều khoản sử dụng này được điều chỉnh và giải thích theo pháp luật của nước Cộng hòa Xã hội Chủ nghĩa Việt Nam mà không bị ảnh hưởng bởi bất kỳ xung đột hoặc lựa chọn điều khoản luật nào gây ra việc áp dụng luật địa phương của bất kỳ vùng lãnh thổ nào khác. Mọi tranh chấp, mâu thuẫn hoặc khác biệt phát sinh từ việc thực hiện (&quot;Tranh Chấp&quot;) này sẽ được Các Bên thống nhất giải quyết bằng hòa giải và thương lượng. Trong trường hợp không thỏa thuận được với nhau về việc giải quyết Tranh Chấp trong vòng ba mươi (30) ngày kể từ ngày xảy ra Tranh Chấp, mỗi bên có quyền yêu cầu Trung tâm trọng tài quốc tế Việt Nam (VIAC) bên cạnh Phòng Thương mại và Công nghiệp Việt Nam (VCCI) giải quyết theo thủ tục tố tụng của cơ quan trọng tài này. Nơi giải quyết tranh chấp sẽ tại Thành phố Hồ Chí Minh. Ngôn ngữ giải quyết tranh chấp sẽ bằng tiếng Việt.
                                    </p>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-900">9.2 Tính hiệu lực từng phần</h3>
                                    <p className="mt-1.5">
                                        Nếu bất kỳ điều khoản nào của Điều khoản sử dụng này bị vô hiệu hoặc không thể thi hành được, dù là toàn bộ hay từng phần thì sự vô hiệu hoặc không thể thi hành đó sẽ không ảnh hưởng tới hiệu lực của các điều khoản còn lại, các điều khoản khác đó sẽ vẫn có đầy đủ giá trị và hiệu lực.
                                    </p>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-900">9.3 Giới hạn trách nhiệm</h3>
                                    <p className="mt-1.5">
                                        VTicket sẽ không chịu trách nhiệm bồi thường đối với bất kỳ chi phí, tổn thất hoặc thiệt hại nào cho dù trực tiếp hay gián tiếp, có liên quan tới hoặc là hậu quả của việc sử dụng hoặc không thể sử dụng được Sàn thương mại điện tử VTicket bởi bất cứ bên nào, hoặc liên quan đến việc không hoạt động, sai sót, thiếu sót, gián đoạn, các nhược điểm, hay sự chậm trễ trong hoạt động hay truyền tải, do vi rút máy tính hoặc do đường truyền hoặc do gián đoạn hệ thống nằm ngoài tầm kiểm soát hợp lý của VTicket.
                                    </p>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-900">9.4 Bồi thường</h3>
                                    <p className="mt-1.5">
                                        Quý khách đồng ý bồi thường và giữ cho VTicket, công ty liên kết và các giám đốc, cán bộ, đại lý và nhân viên của VTicket hoàn toàn không bị ảnh hưởng bởi các khiếu nại, thiệt hại, tổn thất (bao gồm nhưng không giới hạn tổn thất lợi nhuận), và các chi phí bao gồm phí luật sư phát sinh từ hoặc là kết quả của việc quý khách vi phạm, không tuân thủ, bỏ sót hoặc trì hoãn bất kỳ điều khoản và điều kiện của Điều khoản sử dụng này và/hoặc phát sinh từ hoặc liên quan đến Điều khoản sử dụng này.
                                    </p>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-900">9.5 Chuyển nhượng</h3>
                                    <p className="mt-1.5">
                                        Quý khách không được phép chuyển nhượng các quyền và nghĩa vụ của mình theo Điều khoản sử dụng này trừ khi được sự đồng ý bằng văn bản của VTicket. VTicket được quyền chuyển nhượng và giao thầu lại bất kỳ quyền và nghĩa vụ của mình theo Điều khoản sử dụng này cho bất kỳ bên thứ ba nào.
                                    </p>
                                </div>
                            </div>
                        </section>

                        <section className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
                            <p>
                                Mọi thắc mắc liên quan đến Điều khoản sử dụng, vui lòng liên hệ{" "}
                                <a href="mailto:support@vticket.vn" className="font-semibold text-gray-900 hover:underline">
                                    support@vticket.vn
                                </a>{" "}
                                hoặc hotline <span className="font-semibold text-gray-900">1900 6868</span>.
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
                            to="/ticket-policy"
                            className="inline-flex items-center text-sm font-semibold text-gray-900 hover:underline"
                        >
                            Xem Chính sách mua vé →
                        </Link>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}

export default TermsOfUsePage;
