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
              CHÍNH SÁCH BẢO MẬT THÔNG TIN CÁ NHÂN CỦA NGƯỜI TIÊU DÙNG
            </h1>
          </div>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-gray-700 sm:text-base">
            <section>
              <h2 className="text-lg font-semibold text-gray-900">
                1. Sự chấp thuận
              </h2>
              <p className="mt-2">
                Bằng việc trao cho chúng tôi thông tin cá nhân của thành viên và sử dụng STMĐT VTicket, thành viên đồng ý thông tin cá nhân của thành viên sẽ được thu thập, sử dụng như được nêu trong Chính sách bảo mật thông tin (&quot;Chính Sách&quot;). Nếu thành viên không đồng ý với Chính Sách này, thành viên dừng cung cấp cho chúng tôi bất cứ thông tin cá nhân nào và/hoặc sử dụng các quyền như được nêu tại Mục 7 dưới đây.
              </p>
              <p className="mt-2">
                Chúng tôi bảo lưu quyền sửa đổi, bổ sung nhằm hoàn thiện đối với Chính Sách này vào bất kỳ thời điểm nào. Chúng tôi khuyến khích thành viên thường xuyên xem lại Chính Sách Bảo Mật Thông Tin này để có được những cập nhật mới nhất đảm bảo thành viên biết và thực hiện quyền quản lý thông tin cá nhân của mình.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">
                2. Mục đích thu thập thông tin cá nhân
              </h2>
              <p className="mt-2">
                Chúng tôi thu thập thông tin cá nhân chỉ cần thiết nhằm phục vụ cho các mục đích:
              </p>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  <span className="font-semibold text-gray-900">Đơn Hàng:</span> để xử lý các vấn đề liên quan đến đơn đặt hàng của thành viên;
                </li>
                <li>
                  <span className="font-semibold text-gray-900">Duy Trì Tài Khoản:</span> để tạo và duy trì tài khoản của thành viên với chúng tôi, bao gồm cả các chương trình khách hàng thân thiết hoặc các chương trình ưu đãi đi kèm với tài khoản của thành viên;
                </li>
                <li>
                  <span className="font-semibold text-gray-900">Dịch Vụ Người Tiêu Dùng, Dịch Vụ Chăm Sóc Khách Hàng:</span> bao gồm các phản hồi cho các yêu cầu, khiếu nại và phản hồi của thành viên;
                </li>
                <li>
                  <span className="font-semibold text-gray-900">Cá Nhân Hóa:</span> Chúng tôi có thể tổ hợp dữ liệu được thu thập để có một cái nhìn hoàn chỉnh hơn về một người tiêu dùng và từ đó cho phép chúng tôi phục vụ tốt hơn với sự cá nhân hóa mạnh hơn ở các khía cạnh, bao gồm nhưng không giới hạn: (i) để cải thiện và cá nhân hóa trải nghiệm của thành viên trên STMĐT VTicket; (ii) để cải thiện các tiện ích, dịch vụ, điều chỉnh chúng phù hợp với các nhu cầu được cá thể hóa và đi đến những ý tưởng dịch vụ mới; (iii) để phục vụ thành viên với những giới thiệu, quảng cáo được điều chỉnh phù hợp với sự quan tâm của thành viên;
                </li>
                <li>
                  <span className="font-semibold text-gray-900">An Ninh:</span> cho các mục đích ngăn ngừa các hoạt động phá hủy tài khoản người dùng của khách hàng hoặc các hoạt động giả mạo khách hàng;
                </li>
                <li>
                  <span className="font-semibold text-gray-900">Theo yêu cầu của pháp luật:</span> tùy quy định của pháp luật vào từng thời điểm, chúng tôi có thể thu thập, lưu trữ và cung cấp theo yêu cầu của cơ quan nhà nước có thẩm quyền.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">
                3. Phạm vi thu thập và sử dụng thông tin
              </h2>
              <p className="mt-2 font-medium text-gray-900">
                Chúng tôi thu thập thông tin cá nhân của thành viên khi:
              </p>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  <span className="font-semibold text-gray-900">Thành viên trực tiếp cung cấp cho chúng tôi:</span> Đó là các thông tin cá nhân thành viên cung cấp cho chúng tôi được thực hiện chủ yếu trên STMĐT VTicket bao gồm: họ tên, địa chỉ thư điện tử (email), số điện thoại, địa chỉ, thông tin đăng nhập tài khoản bao gồm thông tin bất kỳ cần thiết để thiết lập tài khoản ví dụ như tên đăng nhập, mật khẩu đăng nhập, ID/địa chỉ đăng nhập và câu hỏi/trả lời an ninh.
                </li>
                <li>
                  <span className="font-semibold text-gray-900">Bạn tương tác với chúng tôi:</span> Chúng tôi sử dụng cookies và công nghệ theo dấu khác để thu thập một số thông tin khi bạn tương tác trên STMĐT VTicket.
                </li>
                <li>
                  <span className="font-semibold text-gray-900">Từ những nguồn hợp pháp khác:</span> Chúng tôi có thể sẽ thu thập thông tin cá nhân từ các nguồn hợp pháp khác.
                </li>
              </ul>

              <p className="mt-4 font-medium text-gray-900">
                STMĐT VTicket sử dụng thông tin thành viên cung cấp để:
              </p>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>Cung cấp các dịch vụ đến Thành viên;</li>
                <li>Gửi các thông báo về các hoạt động trao đổi thông tin giữa thành viên và STMĐT VTicket;</li>
                <li>Ngăn ngừa các hoạt động phá hủy tài khoản người dùng của thành viên hoặc các hoạt động giả mạo Thành viên;</li>
                <li>Liên lạc và giải quyết với thành viên trong những trường hợp đặc biệt;</li>
                <li>Không sử dụng thông tin cá nhân của thành viên ngoài mục đích xác nhận và liên hệ có liên quan đến giao dịch tại VTicket;</li>
                <li>Trong trường hợp có yêu cầu của pháp luật: STMĐT VTicket có trách nhiệm hợp tác cung cấp thông tin cá nhân thành viên khi có yêu cầu từ cơ quan tư pháp bao gồm: Viện kiểm sát, tòa án, cơ quan công an điều tra liên quan đến hành vi vi phạm pháp luật nào đó của thành viên. Ngoài ra, không ai có quyền xâm phạm vào thông tin cá nhân của thành viên.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">
                4. Thời gian lưu trữ thông tin
              </h2>
              <p className="mt-2">
                Dữ liệu cá nhân của Thành viên sẽ được lưu trữ cho đến khi có yêu cầu xóa hoặc hủy bỏ, hoặc tự thành viên đăng nhập và thực hiện xóa hoặc hủy bỏ. Còn lại trong mọi trường hợp thông tin cá nhân thành viên sẽ được bảo mật trên máy chủ của VTicket.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">
                5. Những người hoặc tổ chức có thể được tiếp cận với thông tin đó
              </h2>
              <p className="mt-2">
                Chúng tôi sẽ không cung cấp thông tin cá nhân của Thành viên cho bất kỳ bên thứ ba nào, trừ một số hoạt động cần thiết dưới đây:
              </p>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>Các đối tác là bên cung cấp dịch vụ cho chúng tôi liên quan đến thực hiện đơn hàng và chỉ giới hạn trong phạm vi thông tin cần thiết cũng như áp dụng các quy định đảm bảo an ninh, bảo mật các thông tin cá nhân.</li>
                <li>Chúng tôi có thể sử dụng dịch vụ từ một nhà cung cấp dịch vụ là bên thứ ba để thực hiện một số hoạt động liên quan đến STMĐT VTicket và khi đó bên thứ ba này có thể truy cập hoặc xử lý các thông tin cá nhân trong quá trình cung cấp các dịch vụ đó. Chúng tôi yêu cầu các bên thứ ba này tuân thủ mọi luật lệ về bảo vệ thông tin cá nhân liên quan và các yêu cầu về an ninh liên quan đến thông tin cá nhân.</li>
                <li>Các chương trình có tính liên kết, đồng thực hiện, thuê ngoài cho các mục đích được nêu tại Mục 2 và luôn áp dụng các yêu cầu bảo mật thông tin cá nhân.</li>
                <li>
                  <span className="font-semibold text-gray-900">Yêu cầu pháp lý:</span> Chúng tôi có thể tiết lộ các thông tin cá nhân nếu điều đó do luật pháp yêu cầu và việc tiết lộ như vậy là cần thiết một cách hợp lý để tuân thủ các quy trình pháp lý.
                </li>
                <li>
                  <span className="font-semibold text-gray-900">Chuyển giao kinh doanh (nếu có):</span> trong trường hợp sáp nhập, hợp nhất toàn bộ hoặc một phần với đơn vị khác, bên nhận chuyển giao sẽ có quyền truy cập thông tin được chúng tôi lưu trữ, duy trì trong đó bao gồm cả thông tin cá nhân.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">
                6. Địa chỉ của đơn vị thu thập và quản lý thông tin cá nhân
              </h2>
              <div className="mt-2 rounded-xl bg-gray-50 p-4 text-sm text-gray-700 space-y-1">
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
              </div>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">
                7. Phương tiện và công cụ để người dùng tiếp cận và chỉnh sửa dữ liệu cá nhân của mình
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  Thành viên có quyền tự kiểm tra, cập nhật, điều chỉnh, xóa, hoặc hủy bỏ thông tin cá nhân của mình bằng cách đăng nhập vào{" "}
                  <Link to="/profile" className="font-semibold text-gray-900 hover:underline">
                    Hồ sơ cá nhân
                  </Link>{" "}
                  và chỉnh sửa hoặc xóa thông tin cá nhân hoặc yêu cầu VTicket thực hiện việc này.
                </li>
                <li>
                  Thành viên có quyền gửi yêu cầu hoặc nhờ ban quản trị STMĐT VTicket hỗ trợ và cung cấp lại mật khẩu hoặc tài khoản do quên mật khẩu hoặc bị khóa do đăng nhập sai nhiều lần bằng cách gọi về Hotline:{" "}
                  <span className="font-semibold text-gray-900">1900 6868</span> hoặc gửi thông tin cần hỗ trợ qua email của ban quản trị:{" "}
                  <a href="mailto:support@vticket.vn" className="font-semibold text-gray-900 hover:underline">
                    support@vticket.vn
                  </a>
                  .
                </li>
                <li>
                  Thành viên có quyền gửi khiếu nại về việc lộ thông tin cá nhân cho bên thứ 3 đến Ban quản trị của STMĐT VTicket. Khi tiếp nhận những phản hồi này, VTicket sẽ xác nhận lại thông tin, phải có trách nhiệm trả lời lý do và hướng dẫn thành viên khôi phục và bảo mật lại thông tin.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">
                8. Cam kết bảo mật thông tin cá nhân khách hàng
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  Thông tin cá nhân của thành viên trên VTicket được VTicket cam kết bảo mật tuyệt đối theo chính sách bảo vệ thông tin cá nhân của VTicket. Việc thu thập và sử dụng thông tin của mỗi thành viên chỉ được thực hiện khi có sự đồng ý của khách hàng đó trừ những trường hợp pháp luật có quy định khác.
                </li>
                <li>
                  Không sử dụng, không chuyển giao, cung cấp hay tiết lộ cho bên thứ 3 nào về thông tin cá nhân của thành viên khi không có sự cho phép đồng ý từ thành viên.
                </li>
                <li>
                  Trong trường hợp máy chủ lưu trữ thông tin bị hacker tấn công dẫn đến mất mát dữ liệu cá nhân thành viên, VTicket sẽ có trách nhiệm thông báo vụ việc cho cơ quan chức năng điều tra xử lý kịp thời và thông báo cho thành viên được biết.
                </li>
                <li>
                  Bảo mật tuyệt đối mọi thông tin giao dịch trực tuyến của Thành viên bao gồm thông tin hóa đơn kế toán chứng từ số hóa tại khu vực dữ liệu trung tâm an toàn của VTicket.
                </li>
                <li>
                  Ban quản lý VTicket yêu cầu các cá nhân khi đăng ký là thành viên phải cung cấp đầy đủ thông tin cá nhân có liên quan như: Họ và tên, địa chỉ liên lạc, email, giấy tờ định danh, điện thoại, số tài khoản, thông tin thanh toán... và chịu trách nhiệm về tính pháp lý của những thông tin trên. Ban quản lý VTicket không chịu trách nhiệm cũng như không giải quyết mọi khiếu nại có liên quan đến quyền lợi của Thành viên đó nếu xét thấy tất cả thông tin cá nhân của thành viên đó cung cấp khi đăng ký ban đầu là không chính xác.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">
                9. Hiệu lực
              </h2>
              <p className="mt-2">
                Chính Sách Bảo Mật Thông Tin Cá Nhân có hiệu lực áp dụng trên hệ thống VTicket kể từ ngày công bố.
              </p>
            </section>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-6">
            <Link
              to="/register"
              className="inline-flex items-center text-sm font-semibold text-gray-900 hover:underline"
            >
              ← Quay lại trang Đăng ký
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

export default PrivacyPolicyPage;
