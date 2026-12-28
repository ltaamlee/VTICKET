import { Link } from "react-router-dom";
import Header from "../../../layout/Header";
import Footer from "../../../layout/Footer";

function OrganizerTermsPage() {
    return (
        <div className="flex min-h-screen flex-col bg-gray-50">
            <Header />

            <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
                <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-10">
                    <div className="border-b border-gray-200 pb-6">
                        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                            ĐIỀU KHOẢN SỬ DỤNG ÁP DỤNG CHO NHÀ TỔ CHỨC SỰ KIỆN
                        </h1>
                    </div>

                    <div className="mt-8 space-y-6 text-sm leading-relaxed text-gray-700 sm:text-base">
                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                1. Quy định chung
                            </h2>
                            <p className="mt-2">
                                Chào mừng Quý Nhà tổ chức sự kiện đến với Sàn giao dịch thương mại điện tử VTicket, được đăng ký và hoạt động như một website thương mại điện tử để các thương nhân, tổ chức, cá nhân khác có thể tiến hành toàn bộ quy trình mua bán hàng hóa, dịch vụ trên đó theo hình thức hoạt động là: Website cho phép người tham gia được mở các gian hàng/sự kiện để trưng bày, giới thiệu hàng hóa hoặc dịch vụ và Khách hàng thực hiện mua sắm trên đó. Điều khoản sử dụng này bao gồm các điều khoản (&quot;Điều khoản sử dụng&quot;) mang tính ràng buộc pháp lý giữa Nhà tổ chức sự kiện (&quot;Nhà tổ chức&quot; hoặc &quot;bạn&quot;) và VTicket, đơn vị sở hữu, điều hành và cung cấp đa dạng các loại hình dịch vụ tùy thuộc vào mức độ yêu cầu của bạn.
                            </p>
                            <p className="mt-2">
                                Trước khi sử dụng dịch vụ của Sàn thương mại điện tử VTicket, Nhà tổ chức cần đọc và chấp thuận điều khoản, điều kiện, quy định, chính sách hoặc thủ tục được quy định trong Điều khoản sử dụng này. Nếu như Nhà tổ chức không đồng ý với những điều khoản, điều kiện, quy định, chính sách hoặc thủ tục được nêu ra dưới đây, vui lòng không sử dụng Dịch vụ của chúng tôi. Điều khoản sử dụng có thể được sửa đổi trên cơ sở thỏa thuận bằng văn bản được ký giữa bạn và đại diện chính thức của VTicket hoặc chỉ bởi VTicket theo như quy định tại mục 2 dưới đây.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                2. Sự Sửa Đổi Bổ Sung Điều Khoản Sử Dụng
                            </h2>
                            <p className="mt-2">
                                VTicket bảo lưu quyền chỉnh sửa, sửa đổi và bổ sung bất kỳ nội dung nào của Điều khoản sử dụng tại bất kỳ thời điểm nào nếu xét thấy cần thiết. Các chỉnh sửa, sửa đổi và bổ sung sẽ có hiệu lực ngay khi được đăng tải trên Sàn thương mại điện tử VTicket. Nhà tổ chức đồng ý rằng sẽ thường xuyên cập nhật các Điều khoản sử dụng và mọi sửa đổi của Điều khoản sử dụng này sẽ cấu thành sự đồng ý và chấp thuận của Nhà tổ chức đối với các sửa đổi này dù rằng đã được cập nhật bởi Nhà tổ chức hay chưa. Việc tiếp tục sử dụng Dịch vụ của chúng tôi đồng nghĩa Nhà tổ chức đang đồng ý với những điều khoản sửa đổi.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                3. Sử Dụng Dịch Vụ
                            </h2>
                            <p className="mt-2">
                                Nhà tổ chức theo đây chỉ định VTicket cung cấp, và VTicket đồng ý cung cấp cho Nhà tổ chức sự kiện Dịch vụ sàn thương mại điện tử không độc quyền, không được chuyển nhượng để Nhà Tổ chức có thể truy cập và sử dụng cho một mục đích duy nhất là đăng bán, quảng bá, quản lý, theo dõi, thu lệ phí đăng ký sự kiện của mình trên Sàn thương mại điện tử VTicket (&quot;Dịch vụ&quot;). Sự kiện của Nhà tổ chức sự kiện chỉ được phép đăng ký trong trường hợp (i) Tuân thủ Điều khoản sử dụng này, và (ii) trong phạm vi cho phép của tất cả các luật và quy định hiện hành.
                            </p>
                            <p className="mt-2">
                                Nhà tổ chức không được quyền trực tiếp hoặc gián tiếp: (i) sửa đổi, sao chép hoặc tạo ra các dẫn xuất của bất kỳ phần nào của Dịch vụ hoặc nội dung trang web; (ii) đảo ngược, tháo rời, dịch ngược hoặc cố gắng khám phá mã nguồn hoặc cấu trúc, trình tự và tổ chức của tất cả hoặc một phần của các dịch vụ (ngoại trừ việc hạn chế này không được quy định trong các mức độ hạn chế về kỹ thuật đảo ngược bị cấm bởi quy định của pháp luật); (iii) thuê, cho thuê, bán lại, phân phối hoặc sử dụng các dịch vụ cho chung dịch vụ, hoặc các mục đích thương mại nào khác mà không có được sự đồng ý trước bằng văn bản của VTicket; (iv) loại bỏ hoặc thay đổi bất kỳ quyền sở hữu hay quyền sở hữu trí tuệ của VTicket đối với các Dịch vụ hoặc trang web nội dung; hoặc (v) tham gia vào bất kỳ hoạt động nào cản trở hoặc phá hoại các dịch vụ.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                4. Nghĩa Vụ Đăng Ký Của Nhà Tổ Chức
                            </h2>
                            <p className="mt-2">
                                Nhà tổ chức chịu trách nhiệm cung cấp các thông tin trung thực, đầy đủ và chính xác các thông tin được quy định tại mẫu đăng ký (&quot;Thông tin Đăng ký&quot;) bao gồm nhưng không giới hạn các thông tin về: tên, địa chỉ trụ sở chính (đối với tổ chức) hoặc địa chỉ cư trú (đối với cá nhân); Số, ngày cấp và nơi cấp giấy chứng nhận đăng ký doanh nghiệp hoặc quyết định thành lập (đối với tổ chức) hoặc mã số thuế cá nhân / giấy tờ định danh của cá nhân; số điện thoại liên lạc hoặc một phương thức liên hệ trực tuyến khác. Nếu như nhà tổ chức cung cấp bất kỳ thông tin nào thiếu chính xác, không đầy đủ, không đúng sự thật, VTicket có quyền đình chỉ hoặc chấm dứt quyền truy cập tài khoản của Nhà tổ chức và từ chối mọi yêu cầu sử dụng Dịch vụ của Nhà tổ chức trong hiện tại hoặc tương lai.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                5. Tài Khoản, Mật Khẩu Và Bảo Mật
                            </h2>
                            <p className="mt-2">
                                Nhà tổ chức chịu trách nhiệm quản lý và bảo mật các thông tin đăng nhập vào tài khoản của Nhà tổ chức trên sàn VTicket như số điện thoại, địa chỉ thư điện tử, mã OTP... VTicket sẽ không chịu bất cứ trách nhiệm nào liên quan đến các tổn thất mà Nhà tổ chức phải chịu khi Nhà tổ chức bị lộ các thông tin trên do lỗi từ phía Nhà tổ chức. Đồng thời, Nhà tổ chức có trách nhiệm thông báo cho VTicket ngay khi có bất kỳ hành vi vi phạm nào về bảo mật hoặc sử dụng trái phép tài khoản của Nhà tổ chức, đảm bảo rằng Nhà tổ chức phải thực hiện đăng thoát khỏi tài khoản sau mỗi lần sử dụng trên STMĐT VTicket. VTicket được miễn trừ toàn bộ trách nhiệm trong trường hợp có bất cứ sự mất mát, hư hỏng hay trách nhiệm nào khác nếu Nhà tổ chức không tuân thủ Điều khoản sử dụng này hay do sự truy cập trái phép vào tài khoản của Nhà tổ chức. Trong trường hợp có bất kỳ tranh chấp giữa hai hoặc nhiều bên về quyền sở hữu tài khoản của Nhà tổ chức trên VTicket, Nhà tổ chức đồng ý rằng VTicket có quyền duy nhất để đưa ra phán quyết quyết định cuối cùng (có thể bao gồm việc chấm dứt hoặc đình chỉ tài khoản tranh chấp) đối với tài khoản đang tranh chấp.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                6. Quyền và Trách nhiệm của Nhà tổ chức
                            </h2>
                            <div className="mt-3 space-y-4">
                                <div>
                                    <h3 className="font-semibold text-gray-900">6.1 Quyền của Nhà tổ chức</h3>
                                    <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
                                        <li>(i) Thành viên sẽ được cấp một tài khoản và mật khẩu riêng để được vào sử dụng trong việc quản lý những giao dịch tại VTicket thông qua trang quản trị VTicket và đăng tin sự kiện, đăng tin khuyến mại của mình trên STMĐT VTicket.</li>
                                        <li>(ii) Thành viên sẽ được nhân viên của STMĐT VTicket hướng dẫn sử dụng các công cụ, các tính năng phục vụ cho việc sử dụng các dịch vụ tiện ích trên STMĐT VTicket.</li>
                                        <li>(iii) Thành viên có quyền đóng góp ý kiến cho STMĐT VTicket trong quá trình hoạt động. Các kiến nghị được gửi trực tiếp bằng thư hoặc email đến cho STMĐT VTicket.</li>
                                        <li>(iv) Nhà tổ chức sự kiện được đăng bán các sự kiện và thực hiện các chương trình khuyến mại, hưởng các chính sách ưu đãi do ban quản trị STMĐT VTicket đề ra trong quá trình hoạt động theo thỏa thuận/hợp đồng đã ký kết.</li>
                                    </ul>
                                </div>

                                <div>
                                    <h3 className="font-semibold text-gray-900">6.2 Trách nhiệm của Nhà tổ chức</h3>
                                    <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
                                        <li>Thành viên có trách nhiệm cung cấp đầy đủ và chính xác thông tin: (i) Tên và địa chỉ trụ sở chính đối với tổ chức hoặc tên và địa chỉ thường trú đối với cá nhân; (ii) Số, ngày cấp và nơi cấp giấy chứng nhận đăng ký kinh doanh đối với tổ chức hoặc mã số thuế cá nhân của cá nhân; (iii) Số điện thoại hoặc email cho STMĐT VTicket.</li>
                                        <li>Thành viên sẽ tự chịu trách nhiệm về bảo mật và lưu giữ mọi hoạt động sử dụng dịch vụ dưới tên đăng ký, mật khẩu và hộp thư điện tử của mình.</li>
                                        <li>Thành viên có trách nhiệm thông báo kịp thời cho STMĐT VTicket về những hành vi sử dụng trái phép, lạm dụng, vi phạm bảo mật, lưu giữ tên đăng ký và mật khẩu của mình để hai bên cùng hợp tác xử lý.</li>
                                        <li>Thành viên cam kết những thông tin cung cấp cho STMĐT VTicket và những thông tin đang tải lên STMĐT VTicket là chính xác.</li>
                                        <li>Thành viên tự chịu trách nhiệm về nội dung, hình ảnh của thông tin của mình và các thông tin khác trong toàn bộ quá trình giao dịch với các đối tác trên STMĐT VTicket.</li>
                                        <li>Thành viên có trách nhiệm cung cấp đầy đủ thông tin về sự kiện được đăng bán trên STMĐT VTicket và hỗ trợ STMĐT VTicket trong việc giải quyết tranh chấp phát sinh giữa Người tham gia sự kiện và Nhà tổ chức sự kiện diễn ra qua Sàn.</li>
                                        <li>Thành viên đảm bảo tính chính xác, trung thực của thông tin về sự kiện được đăng bán trên STMĐT VTicket.</li>
                                        <li>Thành viên có trách nhiệm bồi thường thiệt hại cho Người tham gia sự kiện nếu chứng minh được lỗi đó thuộc về Nhà tổ chức sự kiện.</li>
                                        <li>Thành viên cam kết, đồng ý không sử dụng dịch vụ của STMĐT VTicket vào những mục đích bất hợp pháp, không hợp lý, lừa đảo, đe dọa, thăm dò thông tin bất hợp pháp, phá hoại, tạo ra và phát tán virus gây hư hại tới hệ thống, cấu hình, truyền tải thông tin của STMĐT VTicket hay sử dụng dịch vụ của mình vào mục đích đầu cơ, lũng đoạn thị trường tạo những đơn đặt hàng, chào hàng giả, kể cả phục vụ cho việc phán đoán nhu cầu thị trường. Trong trường hợp vi phạm thì thành viên phải chịu trách nhiệm về các hành vi của mình trước pháp luật.</li>
                                        <li>Thành viên cam kết không được thay đổi, chỉnh sửa, sao chép, truyền bá, phân phối, cung cấp và tạo những công cụ tương tự của dịch vụ do STMĐT VTicket cung cấp cho một bên thứ ba nếu không được sự đồng ý của STMĐT VTicket.</li>
                                        <li>Thành viên không được hành động gây mất uy tín của STMĐT VTicket dưới mọi hình thức như gây mất đoàn kết giữa các thành viên bằng cách sử dụng tên đăng ký thứ hai, thông qua một bên thứ ba hoặc tuyên truyền, phổ biến những thông tin không có lợi cho uy tín của STMĐT VTicket.</li>
                                        <li>Thành viên cung cấp thông tin về tình hình kinh doanh của mình khi có yêu cầu của cơ quan nhà nước có thẩm quyền để phục vụ hoạt động thống kê thương mại điện tử.</li>
                                        <li>Tuân thủ quy định của pháp luật về thanh toán, quảng cáo, khuyến mại, bảo vệ quyền sở hữu trí tuệ, bảo vệ quyền lợi người tiêu dùng và các quy định của pháp luật có liên quan khác khi bán hàng hóa hoặc cung ứng dịch vụ trên STMĐT VTicket.</li>
                                    </ul>
                                </div>
                            </div>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                7. Quyền và Trách nhiệm của Sàn giao dịch thương mại điện tử VTicket
                            </h2>
                            <div className="mt-3 space-y-4">
                                <div>
                                    <h3 className="font-semibold text-gray-900">7.1 Quyền của Sàn giao dịch thương mại điện tử VTicket</h3>
                                    <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
                                        <li>(i) VTicket yêu cầu Nhà tổ chức sự kiện (nhà bán hàng) có trách nhiệm cung cấp các thông tin bắt buộc bao gồm nhưng không giới hạn các thông tin sau: tên và địa chỉ; số giấy chứng nhận đăng ký doanh nghiệp hoặc mã số thuế cá nhân; số điện thoại hoặc phương thức liên hệ trực tuyến khác để tiếp nhận phản ánh về chất lượng hàng hóa, dịch vụ khi đăng ký sử dụng dịch vụ trên STMĐT VTicket.</li>
                                        <li>(ii) VTicket sẽ tiến hành cung cấp các dịch vụ cho những thành viên tham gia sau khi đã hoàn thành các thủ tục và các điều kiện bắt buộc mà STMĐT VTicket nêu ra.</li>
                                        <li>(iii) Trong trường hợp có cơ sở để chứng minh thành viên cung cấp thông tin cho STMĐT VTicket không chính xác, sai lệch, không đầy đủ hoặc vi phạm pháp luật hay thuần phong mỹ tục Việt Nam thì STMĐT VTicket có quyền từ chối, tạm ngừng hoặc chấm dứt quyền sử dụng dịch vụ của thành viên.</li>
                                        <li>(iv) VTicket có thể chấm dứt quyền thành viên và quyền sử dụng một hoặc tất cả các dịch vụ của thành viên và sẽ thông báo cho thành viên trong trường hợp thành viên vi phạm các Quy chế của STMĐT VTicket hoặc có những hành vi ảnh hưởng đến hoạt động kinh doanh trên STMĐT VTicket.</li>
                                        <li>(v) VTicket sẽ xem xét việc chấm dứt quyền sử dụng dịch vụ và quyền thành viên của thành viên nếu thành viên không tham gia hoạt động giao dịch và trao đổi thông tin trên STMĐT VTicket. Nếu muốn tiếp tục trở thành thành viên và được cấp lại quyền sử dụng dịch vụ thì phải đăng ký lại từ đầu theo mẫu và thủ tục của STMĐT VTicket.</li>
                                        <li>(vi) VTicket xây dựng và công bố công khai trên website quy chế hoạt động của sàn giao dịch thương mại điện tử; theo dõi và bảo đảm việc thực hiện quy chế đó trên sàn giao dịch thương mại điện tử. STMĐT VTicket giữ bản quyền sử dụng dịch vụ và các nội dung trên STMĐT VTicket theo các quy định pháp luật về bảo hộ sở hữu trí tuệ tại Việt Nam. Tất cả các biểu tượng, nội dung theo các ngôn ngữ khác nhau đều thuộc quyền sở hữu của VTicket. Nghiêm cấm mọi hành vi sao chép, sử dụng và phổ biến bất hợp pháp các quyền sở hữu trên.</li>
                                        <li>(vii) VTicket giữ quyền được thay đổi bảng, biểu giá dịch vụ và phương thức thanh toán trong thời gian cung cấp dịch vụ cho thành viên theo nhu cầu và điều kiện khả năng của STMĐT VTicket và sẽ báo trước cho thành viên.</li>
                                    </ul>
                                </div>

                                <div>
                                    <h3 className="font-semibold text-gray-900">7.2 Trách nhiệm của Sàn thương mại điện tử VTicket</h3>
                                    <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
                                        <li>(i) STMĐT VTicket thiết lập website để cung cấp dịch vụ sàn thương mại điện tử theo quy định pháp luật.</li>
                                        <li>(ii) STMĐT VTicket có trách nhiệm xây dựng, thực hiện cơ chế kiểm tra, giám sát để đảm bảo việc cung cấp thông tin của Nhà tổ chức sự kiện trên sàn giao dịch thương mại điện tử được thực hiện chính xác đầy đủ.</li>
                                        <li>(iii) Ban quản lý STMĐT VTicket có nghĩa vụ tiếp nhận những phản ánh từ phía người dùng, khách hàng mua, khách hàng bán.</li>
                                        <li>(iv) Ban quản lý STMĐT VTicket chịu trách nhiệm xây dựng Sàn giao dịch bao gồm: thiết kế, vận hành hạ tầng phần mềm, kết nối Internet, xây dựng chính sách phục vụ cho hoạt động STMĐT VTicket trong điều kiện và phạm vi cho phép, hợp tác với các đối tác thanh toán (Ví điện tử VTicket, SePay) để phục vụ giao dịch của thành viên và Người tham gia sự kiện.</li>
                                        <li>(v) STMĐT VTicket công bố công khai cơ chế giải quyết các tranh chấp phát sinh trong quá trình giao dịch trên sàn giao dịch thương mại điện tử. Ban quản lý STMĐT VTicket có trách nhiệm đứng ra làm trung gian trong việc hòa giải nếu xảy ra tranh chấp giữa Người tham gia sự kiện và Nhà tổ chức sự kiện. Sàn sẽ tiếp nhận thông tin phản ánh, khiếu nại và kiểm tra nội dung đó; nếu xét thấy đúng sẽ yêu cầu Nhà tổ chức giải trình và tùy mức độ sai phạm sẽ yêu cầu đền bù cho Người tham gia sự kiện hoặc khóa tài khoản Nhà tổ chức.</li>
                                        <li>(vi) Ban quản lý STMĐT VTicket chịu trách nhiệm xây dựng, bổ sung thông tin, văn bản pháp luật thương mại điện tử và các tin tức liên quan đến hoạt động của STMĐT VTicket.</li>
                                        <li>(vii) Ban quản lý STMĐT VTicket tiến hành các hoạt động xúc tiến, quảng bá Sàn giao dịch TMĐT VTicket trong phạm vi và điều kiện cho phép.</li>
                                        <li>(viii) Ban quản lý STMĐT VTicket cố gắng đến mức cao nhất để duy trì hoạt động bình thường và khắc phục các sự cố kỹ thuật. Tuy nhiên nếu sự cố xảy ra nằm ngoài khả năng kiểm soát (bất khả kháng) mà gây thiệt hại cho thành viên thì STMĐT VTicket không phải chịu trách nhiệm liên đới.</li>
                                        <li>(ix) STMĐT VTicket lưu trữ thông tin đăng ký của thành viên tham gia sàn giao dịch thương mại điện tử và thường xuyên cập nhật những thông tin thay đổi, bổ sung có liên quan.</li>
                                        <li>(x) STMĐT VTicket thiết lập cơ chế cho phép thành viên là người mua thực hiện được quy trình giao kết hợp đồng với chức năng đặt hàng trực tuyến.</li>
                                        <li>(xi) STMĐT VTicket áp dụng các biện pháp cần thiết để đảm bảo an toàn thông tin liên quan đến bí mật kinh doanh của thành viên và thông tin cá nhân của người tiêu dùng.</li>
                                        <li>
                                            (xii) STMĐT VTicket thực hiện kịp thời các biện pháp xử lý khi phát hiện hoặc nhận được phản ánh về hành vi kinh doanh vi phạm pháp luật trên sàn giao dịch thương mại điện tử, cụ thể:
                                            <ul className="mt-1 list-circle space-y-1 pl-5">
                                                <li>Ngăn chặn và loại bỏ khỏi website những thông tin mua bán hàng hóa, cung ứng dịch vụ thuộc danh mục cấm kinh doanh theo quy định của pháp luật;</li>
                                                <li>Gỡ bỏ thông tin về hàng hóa, dịch vụ vi phạm pháp luật trong vòng 24 giờ kể từ khi nhận được yêu cầu của cơ quan quản lý nhà nước có thẩm quyền;</li>
                                                <li>Phối hợp với các chủ thể quyền sở hữu trí tuệ rà soát và gỡ bỏ các sản phẩm xâm phạm quyền sở hữu trí tuệ;</li>
                                                <li>Cảnh cáo hoặc từ chối cung cấp dịch vụ có thời hạn hoặc vĩnh viễn đối với những thành viên có hành vi kinh doanh vi phạm pháp luật;</li>
                                                <li>Các biện pháp khác theo Quy chế hoạt động của STMĐT VTicket.</li>
                                            </ul>
                                        </li>
                                        <li>(xiii) Hỗ trợ cơ quan quản lý nhà nước điều tra, xử lý các hành vi kinh doanh vi phạm pháp luật và giải quyết tranh chấp, khiếu nại: cung cấp thông tin về đối tượng có dấu hiệu vi phạm; thường xuyên cập nhật từ khóa lọc thông tin theo khuyến cáo; tiếp nhận và phản hồi khiếu nại theo quy định.</li>
                                        <li>(xiv) STMĐT VTicket là đầu mối tiếp nhận yêu cầu và cung cấp thông tin trực tuyến cho cơ quan quản lý nhà nước về các đối tượng có dấu hiệu vi phạm pháp luật trong vòng 24 giờ kể từ thời điểm tiếp nhận yêu cầu.</li>
                                        <li>(xv) STMĐT VTicket đại diện cho Nhà tổ chức sự kiện là người nước ngoài (nếu có) trên sàn giải quyết các khiếu nại của người tiêu dùng liên quan đến sự kiện và thông báo nghĩa vụ thuế theo quy định của pháp luật Việt Nam.</li>
                                        <li>(xvi) Là đầu mối tiếp nhận và giải quyết các khiếu nại của người tiêu dùng trong trường hợp một giao dịch thực hiện trên sàn có nhiều hơn 02 bên tham gia.</li>
                                        <li>(xvii) Lưu trữ thông tin về các giao dịch đặt hàng được thực hiện trên sàn giao dịch thương mại điện tử theo quy định của pháp luật về kế toán.</li>
                                    </ul>
                                </div>
                            </div>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                8. Quản lý quy định về đăng tin
                            </h2>
                            <p className="mt-2">
                                Nhà tổ chức phải chịu trách nhiệm cho tất cả các nội dung mà Nhà tổ chức cung cấp, đăng tải, sử dụng dưới bất kỳ hình thức khác nhau thông qua các Dịch vụ. Nhà tổ chức đồng ý tuân thủ các quy định về việc đăng tin trên Sàn thương mại điện tử VTicket như sau:
                            </p>
                            <ul className="mt-2 list-disc space-y-1.5 pl-5">
                                <li>(i) Thông tin sự kiện phải đảm bảo thống nhất, rõ ràng, chính xác, trung thực, không gây nhầm lẫn cho Khách hàng.</li>
                                <li>(ii) Không được dùng logo hoặc hình ảnh thuộc quyền sở hữu của Nhà tổ chức khác hoặc bất kỳ tổ chức, cá nhân nào mà chưa được phép.</li>
                                <li>(iii) Thông tin sự kiện đăng tải phải trùng khớp, phù hợp, thống nhất với thông tin được kê khai trong hồ sơ đăng ký với cơ quan Nhà nước.</li>
                                <li>(iv) Không được dùng các hình ảnh không phù hợp với thuần phong mỹ tục của Việt Nam.</li>
                                <li>(v) Không đăng tải các thông tin có chứa các thuật ngữ nhạy cảm, từ khóa bị cấm trên STMĐT VTicket.</li>
                                <li>(vi) Không được đăng tải các hình ảnh, thông tin không chính xác, sai lệch; các thông tin có tính kích động, phản động, bạo động, thù hận, bạo lực, thảm họa, chính trị, tôn giáo, văn hóa, chủng tộc, định kiến về giới, về người khuyết tật,… dưới bất cứ hình thức nào.</li>
                                <li>(vii) Không được đăng tải các hình ảnh, thông tin chỉ trích, bôi bác, vu khống, xuyên tạc, xúc phạm nhân phẩm của bất cứ cá nhân hay tổ chức nào khác.</li>
                                <li>(viii) Không đăng tải các thông tin, hình ảnh, nội dung ảo, trùng lặp, vô nghĩa, spam hoặc gây rác hệ thống.</li>
                                <li>(ix) Không sử dụng, đăng tải hình ảnh hoặc thông tin riêng hợp pháp của cơ quan, tổ chức, cá nhân khác trên STMĐT VTicket mà không được sự cho phép của chủ sở hữu thông tin đó.</li>
                                <li>(x) Không được đăng tải thông tin, quảng cáo, thông điệp, tiếp thị kêu gọi, khuyến khích thành viên của VTicket ngưng sử dụng dịch vụ, rời khỏi trang của VTicket hoặc chuyển hướng sang một trang thương mại điện tử khác.</li>
                                <li>(xi) Người tổ chức đăng tải các quảng cáo cần tuân thủ theo Luật Quảng Cáo.</li>
                                <li>(xii) STMĐT VTicket được quyền điều chỉnh, sửa đổi, gỡ bỏ các thông tin không chính xác của Hàng hóa, Dịch vụ hoặc chuyển sang chuyên mục khác được cho là phù hợp.</li>
                                <li>(xiii) Các Hàng hóa, Dịch vụ chứa thông tin và hình ảnh không phù hợp, STMĐT VTicket có quyền từ chối khi kiểm duyệt và/hoặc gỡ bỏ ra khỏi hiển thị trên website STMĐT VTicket mà không cần báo trước.</li>
                            </ul>

                            <div className="mt-4 space-y-4">
                                <div>
                                    <h3 className="font-semibold text-gray-900">8.1 Hàng hóa dịch vụ được đăng tải</h3>
                                    <p className="mt-1">Các sự kiện được đăng bán trên STMĐT VTicket nếu đáp ứng đầy đủ các quy định như sau:</p>
                                    <ul className="mt-1 list-disc space-y-1 pl-5">
                                        <li>(i) Không trái với quy định của pháp luật.</li>
                                        <li>(ii) Không thuộc sự kiện bị cấm, hạn chế theo quy định của pháp luật.</li>
                                        <li>(iii) Không vi phạm pháp luật sở hữu trí tuệ, pháp luật cạnh tranh và các quy định pháp luật khác.</li>
                                        <li>(iv) Tùy theo quyết định của riêng mình, STMĐT VTicket có quyền áp dụng các biện pháp kiểm tra đột xuất tất cả sự kiện đăng bán trên STMĐT VTicket hoặc áp dụng các ngăn chặn bổ sung tùy theo từng trường hợp cụ thể.</li>
                                    </ul>
                                </div>

                                <div>
                                    <h3 className="font-semibold text-gray-900">8.2 Danh sách sản phẩm bị cấm/hạn chế giao dịch tại STMĐT VTicket</h3>
                                    <ul className="mt-1 list-disc space-y-1 pl-5">
                                        <li>(i) Súng săn và đạn súng săn, vũ khí thể thao, công cụ hỗ trợ;</li>
                                        <li>(ii) Thuốc lá điếu, xì gà và các dạng thuốc lá thành phẩm khác;</li>
                                        <li>(iii) Thực vật, động vật hoang dã quý hiếm, bao gồm cả vật sống và các bộ phận của chúng đã được chế biến;</li>
                                        <li>(iv) Các hàng hóa hạn chế kinh doanh khác theo quy định của pháp luật;</li>
                                        <li>(v) Trường hợp quy định pháp luật có thay đổi thì áp dụng theo sự thay đổi đó.</li>
                                    </ul>
                                </div>

                                <div>
                                    <h3 className="font-semibold text-gray-900">8.3 Sản phẩm giao dịch có điều kiện theo quy định pháp luật hiện hành</h3>
                                    <p className="mt-1">
                                        Trường hợp Người tổ chức bán các hàng hóa, dịch vụ thuộc danh mục hàng hóa, dịch vụ kinh doanh có điều kiện theo quy định của pháp luật thì phải cung cấp Giấy chứng nhận đủ điều kiện kinh doanh đối với hàng hóa, dịch vụ đó.
                                    </p>
                                </div>

                                <div>
                                    <h3 className="font-semibold text-gray-900">8.4 Hành vi cấm trong quảng cáo</h3>
                                    <ul className="mt-1 list-disc space-y-1 pl-5">
                                        <li>(i) Quảng cáo những sản phẩm, hàng hóa, dịch vụ bị cấm hoặc hạn chế kinh doanh.</li>
                                        <li>(ii) Quảng cáo làm tiết lộ bí mật nhà nước, phương hại đến độc lập, chủ quyền quốc gia, an ninh, quốc phòng.</li>
                                        <li>(iii) Quảng cáo thiếu thẩm mỹ, trái với truyền thống lịch sử, văn hóa, đạo đức, thuần phong mỹ tục Việt Nam.</li>
                                        <li>(iv) Quảng cáo làm ảnh hưởng đến mỹ quan đô thị, trật tự an toàn giao thông, an toàn xã hội.</li>
                                        <li>(v) Quảng cáo gây ảnh hưởng xấu đến sự tôn nghiêm đối với Quốc kỳ, Quốc huy, Quốc ca, Đảng kỳ, anh hùng dân tộc, danh nhân văn hóa, lãnh tụ, lãnh đạo Đảng, Nhà nước.</li>
                                        <li>(vi) Quảng cáo có tính chất kỳ thị dân tộc, phân biệt chủng tộc, xâm phạm tự do tín ngưỡng, tôn giáo, định kiến về giới, về người khuyết tật.</li>
                                        <li>(vii) Quảng cáo xúc phạm uy tín, danh dự, nhân phẩm của tổ chức, cá nhân.</li>
                                        <li>(viii) Quảng cáo có sử dụng hình ảnh, lời nói, chữ viết của cá nhân khi chưa được cá nhân đó đồng ý, trừ trường hợp được pháp luật cho phép.</li>
                                        <li>(ix) Quảng cáo không đúng hoặc gây nhầm lẫn về khả năng kinh doanh, cung cấp hàng hóa, dịch vụ, số lượng, chất lượng, giá, công dụng, kiểu dáng, bao bì, nhãn hiệu, xuất xứ, phương thức phục vụ, thời hạn bảo hành.</li>
                                        <li>(x) Quảng cáo bằng việc sử dụng phương pháp so sánh trực tiếp về giá cả, chất lượng, hiệu quả sử dụng sản phẩm, hàng hóa, dịch vụ của mình với tổ chức, cá nhân khác.</li>
                                        <li>(xi) Quảng cáo có sử dụng các từ ngữ &quot;nhất&quot;, &quot;duy nhất&quot;, &quot;tốt nhất&quot;, &quot;số một&quot; hoặc từ ngữ có ý nghĩa tương tự mà không có tài liệu hợp pháp chứng minh theo quy định của Bộ Văn hóa, Thể thao và Du lịch.</li>
                                        <li>(xii) Quảng cáo có nội dung cạnh tranh không lành mạnh theo quy định của pháp luật về cạnh tranh.</li>
                                        <li>(xiii) Quảng cáo vi phạm pháp luật về sở hữu trí tuệ.</li>
                                        <li>(xiv) Quảng cáo tạo cho trẻ em có suy nghĩ, lời nói, hành động trái với đạo đức, thuần phong mỹ tục; gây ảnh hưởng xấu đến sức khỏe, an toàn hoặc sự phát triển bình thường của trẻ em.</li>
                                        <li>(xv) Ép buộc cơ quan, tổ chức, cá nhân thực hiện quảng cáo hoặc tiếp nhận quảng cáo trái ý muốn.</li>
                                    </ul>
                                </div>

                                <div>
                                    <h3 className="font-semibold text-gray-900">8.5 Quy định về quản lý thông tin</h3>
                                    <ul className="mt-1 list-disc space-y-1 pl-5">
                                        <li>(i) Nhà Tổ Chức thừa nhận và đồng ý rằng VTicket không sàng lọc trước bất kỳ Nội dung được công bố hoặc cung cấp bởi bạn hoặc bất kỳ bên thứ ba liên quan đến Dịch vụ, nhưng VTicket sẽ có quyền (nhưng không phải là nghĩa vụ) thay đổi, chỉnh sửa hoặc xóa toàn bộ hoặc một phần trong bất kỳ nội dung nào của bạn, hủy bỏ và chấm dứt quyền sử dụng dịch vụ bất cứ lúc nào (có thông báo hoặc không) cho bất kỳ lý do nào hoặc không có lý do.</li>
                                        <li>(ii) Nhà tổ chức thừa nhận và đồng ý rằng VTicket có thể lưu trữ nội dung của bạn và cũng có thể tiết lộ nội dung của bạn theo quy định pháp luật hoặc để: tuân thủ quy định của pháp luật; thực hiện Điều khoản sử dụng này; giải quyết khiếu nại khi cho rằng Nội dung của bạn vi phạm các quyền của bên thứ ba.</li>
                                    </ul>
                                </div>
                            </div>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                9. Phí dịch vụ và các phí khác
                            </h2>
                            <p className="mt-2">
                                Đổi lại việc cung cấp Dịch vụ cho Nhà tổ chức sự kiện, Nhà tổ chức đồng ý thanh toán cho VTicket Phí dịch vụ và phí cho các dịch vụ bổ sung khác (nếu có). Các dịch vụ bổ sung bao gồm nhưng không giới hạn: cho thuê thiết bị soát vé và các thiết bị khác, cung cấp tư vấn và nhân viên hỗ trợ trong thời gian diễn ra sự kiện, và dịch vụ quản lý tài khoản chuyên dụng. Phí dịch vụ và phí dịch vụ bổ sung sẽ được quy định chi tiết trên cơ sở văn bản/thỏa thuận giữa Nhà tổ chức và VTicket, và được đối soát trực tiếp cùng doanh thu bán vé qua SePay và Ví điện tử VTicket.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                10. Chấm dứt tài khoản của Nhà tổ chức trên Sàn thương mại điện tử
                            </h2>
                            <ul className="mt-2 list-disc space-y-1.5 pl-5">
                                <li>(i) VTicket có quyền chấm dứt mật khẩu, tài khoản (hoặc bất kỳ phần nào) hoặc quyền sử dụng các dịch vụ của bạn, và loại bỏ bất kỳ và tất cả các nội dung của bạn trong dịch vụ, bất cứ lúc nào, có lý do hoặc không có lý do, bao gồm nhưng không giới hạn, vì thiếu sử dụng, hoặc không kịp thời trả bất kỳ khoản phí hoặc các khoản tiền khác theo quy định của VTicket hoặc nếu VTicket có lý do cho rằng bạn đã vi phạm bất kỳ quy định nào của Điều khoản sử dụng này. Việc chấm dứt quyền sử dụng dịch vụ có thể được thực hiện mà không cần thông báo trước.</li>
                                <li>(ii) Nhà tổ chức đồng ý rằng VTicket không chịu trách nhiệm với bạn hoặc bất kỳ bên thứ ba nào về việc chấm dứt quyền sử dụng hoặc truy cập dịch vụ của bạn.</li>
                            </ul>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                11. Trách nhiệm của Nhà tổ chức đối với sự kiện bị trì hoãn hoặc bị hủy
                            </h2>
                            <p className="mt-2">
                                Nhà tổ chức có trách nhiệm quy định chi tiết tại tất cả sự kiện của mình được đăng trên Sàn thương mại điện tử VTicket về chính sách thanh toán, hoàn tiền trong trường hợp sự kiện bị trì hoãn hoặc bị hủy. Trong trường hợp bất kỳ sự kiện nào được đăng trên Sàn thương mại điện tử VTicket bị trì hoãn hoặc bị hủy, Nhà tổ chức có trách nhiệm thông báo trước cho VTicket tối thiểu trước 03 (ba) ngày trước khi sự kiện bị hoãn hoặc bị hủy. Trong trường hợp nếu trong các sự kiện của Nhà tổ chức không có bất kỳ quy định nào nói trên và nếu phát sinh bất kỳ sự kiện bị trì hoãn hoặc bị hủy mà nhận được khiếu nại từ khách hàng thì VTicket sẽ toàn quyền quyết định về việc hoàn vé cho Khách hàng. Nhà tổ chức sự kiện có trách nhiệm hoàn trả cho VTicket toàn bộ số tiền mà VTicket đã hoàn cho khách hàng và chi phí (nếu có).
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                12. Bảo Đảm
                            </h2>
                            <ul className="mt-2 list-disc space-y-1.5 pl-5">
                                <li>(i) Trong phạm vi năng lực và trách nhiệm của mình, VTicket đảm bảo hoạt động thương mại điện tử trên Sàn thương mại điện tử VTicket ổn định, tuân thủ đúng quy định của pháp luật Việt Nam.</li>
                                <li>(ii) Trừ trường hợp được thỏa thuận khác đi một cách rõ ràng theo Điều khoản sử dụng này hoặc bằng văn bản, VTicket không đảm bảo và không có trách nhiệm đối với bất kỳ nội dung nào của bên thứ ba được công bố trên hoặc trong các nền tảng, dịch vụ hoặc kênh do Nhà tổ chức vận hành. VTicket không chịu trách nhiệm về tính chính xác, sự tuân thủ pháp luật, nghĩa vụ báo cáo cơ quan có thẩm quyền hay bất kỳ khiếu nại nào của bên thứ ba liên quan đến nội dung do Nhà tổ chức cung cấp.</li>
                                <li>
                                    (iii) Nhà tổ chức bảo đảm:
                                    <ul className="mt-1 list-circle space-y-1 pl-5">
                                        <li>Tất cả thông tin cung cấp cho VTicket liên quan đến Nhà tổ chức và Sự kiện là đúng sự thật, chính xác, đầy đủ, cập nhật và không vi phạm pháp luật hay Quyền Sở Hữu Trí Tuệ của bất kỳ người nào khác.</li>
                                        <li>Bất kỳ tài liệu, thiết bị hoặc mạng lưới nào của Nhà tổ chức kết nối với hệ thống của VTicket đều không chứa vi-rút phần mềm hoặc mã độc hại gây cản trở, phá hoại chức năng hệ thống của VTicket.</li>
                                        <li>Tuân thủ các quy định của pháp luật, các chính sách của VTicket, đồng thời phối hợp với VTicket để xử lý các khiếu nại, phản hồi của Khách Hàng về Sản Phẩm/Sự kiện do Nhà tổ chức cung cấp.</li>
                                    </ul>
                                </li>
                            </ul>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                13. Giới Hạn Trách Nhiệm
                            </h2>
                            <p className="mt-2">
                                Không bị ảnh hưởng bởi bất cứ điều khoản nào của Điều khoản sử dụng này, trong mọi trường hợp, tại bất cứ thời điểm nào, trách nhiệm cộng dồn của VTicket đối với Nhà tổ chức hoặc của Nhà tổ chức đối với VTicket theo Điều khoản sử dụng này hoặc phát sinh liên quan đến Điều khoản sử dụng này sẽ không vượt quá tổng Phí dịch vụ mà VTicket nhận được từ Nhà tổ chức.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                14. Bảo Mật
                            </h2>
                            <p className="mt-2">
                                Các điều khoản của Điều khoản sử dụng này là bảo mật và Nhà tổ chức đồng ý không tiết lộ cho bất kỳ người nào, ngoại trừ tiết lộ cho các đại diện và cố vấn chuyên môn của mình hoặc theo yêu cầu của pháp luật hoặc bất kỳ cơ quan tài phán nào trong trường hợp Nhà tổ chức đã thực hiện các thủ tục cần thiết để đảm bảo tính mật của thông tin được cung cấp. Trong trường hợp vi phạm, VTicket sẽ có quyền áp dụng biện pháp khẩn cấp tạm thời và các biện pháp khác được cho phép bởi pháp luật.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-gray-900">
                                15. Quyền Sở Hữu Trí Tuệ
                            </h2>
                            <ul className="mt-2 list-disc space-y-1.5 pl-5">
                                <li>(i) VTicket và/hoặc công ty liên kết VTicket sẽ là chủ sở hữu các quyền, quyền lợi và lợi ích đối với quyền sở hữu trí tuệ của mình trong và đối với tất cả các phiên bản của Sàn thương mại điện tử VTicket và tài liệu liên quan.</li>
                                <li>(ii) Nhà tổ chức thừa nhận và đồng ý rằng dữ liệu khách hàng do VTicket thu thập theo sự đồng ý của khách hàng và theo quy định của pháp luật sẽ là thông tin độc quyền của VTicket, và tất cả quyền, quyền lợi, lợi ích đối với dữ liệu khách hàng thuộc sở hữu của VTicket.</li>
                                <li>(iii) Nhà tổ chức cam kết và đồng ý rằng Nhà tổ chức là chủ sở hữu hoặc có quyền hợp pháp đối với Quyền Sở Hữu Trí Tuệ về sự kiện bao gồm nhưng không giới hạn hình ảnh, video, bản ghi âm, ghi hình, từ ngữ, nội dung và quyền của bên thứ ba liên quan đến sự kiện cung cấp cho VTicket.</li>
                                <li>(iv) Nhà tổ chức xác nhận và đồng ý rằng VTicket sở hữu duy nhất và vô thời hạn đối với tất cả thông tin khách hàng, mọi kết quả công việc được tạo ra bởi VTicket, quyền tác giả, quyền liên quan và các quyền sở hữu công nghiệp khác phát sinh từ Sàn thương mại điện tử VTicket (&quot;Sở Hữu Trí Tuệ của VTicket&quot;). Nhà tổ chức cam kết không sử dụng, sao chép, dịch, tháo rời, dịch ngược, tạo mã nguồn từ mã đối tượng hay thay đổi/xóa các thông báo về Sở Hữu Trí Tuệ của VTicket khi chưa có sự cho phép trước bằng văn bản.</li>
                            </ul>
                        </section>

                        <section className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
                            <p>
                                Để được hỗ trợ về hồ sơ Ban Tổ Chức hoặc đối soát doanh thu, vui lòng liên hệ{" "}
                                <a href="mailto:support@vticket.vn" className="font-semibold text-gray-900 hover:underline">
                                    support@vticket.vn
                                </a>{" "}
                                hoặc hotline <span className="font-semibold text-gray-900">1900 6868</span>.
                            </p>
                        </section>
                    </div>

                    <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-6">
                        <Link
                            to="/organizer/register"
                            className="inline-flex items-center text-sm font-semibold text-gray-900 hover:underline"
                        >
                            ← Đăng ký Ban Tổ Chức
                        </Link>
                        <Link
                            to="/terms-of-use"
                            className="inline-flex items-center text-sm font-semibold text-gray-900 hover:underline"
                        >
                            Xem Điều khoản cho Khách hàng →
                        </Link>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}

export default OrganizerTermsPage;
