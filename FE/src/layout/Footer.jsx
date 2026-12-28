import { Link } from "react-router-dom";
import { Mail, MapPin, Phone } from "lucide-react";
import { useSystemSettings } from "../contexts/SystemSettingsContext";

function Footer() {
    const { settings } = useSystemSettings();
    const brandName = settings.title || "VTicket";

    return (
        <footer className="bg-[#393F4E] text-[13px] text-gray-300">
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                    {/* Cột 1: Liên hệ */}
                    <div className="space-y-5">
                        <div>
                            <p className="font-semibold text-white">Hotline</p>
                            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-300">
                                <Phone className="h-3.5 w-3.5 shrink-0 text-gray-400" aria-hidden="true" />
                                <span>Thứ 2 - Chủ Nhật (8:00 - 22:00)</span>
                            </p>
                            <p className="mt-1 text-base font-bold text-emerald-400">
                                1900 6868
                            </p>
                        </div>

                        <div>
                            <p className="font-semibold text-white">Email</p>
                            <a
                                href="mailto:support@vticket.vn"
                                className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-gray-300 transition-colors hover:text-white"
                            >
                                <Mail className="h-3.5 w-3.5 shrink-0 text-gray-400" aria-hidden="true" />
                                <span>support@vticket.vn</span>
                            </a>
                        </div>

                        <div>
                            <p className="font-semibold text-white">Văn phòng</p>
                            <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-gray-300">
                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-400" aria-hidden="true" />
                                <span>TP. Hồ Chí Minh, Việt Nam</span>
                            </p>
                        </div>
                    </div>

                    {/* Cột 2: Khách hàng & Ban tổ chức */}
                    <div className="space-y-6">
                        <div>
                            <p className="font-semibold text-white">Dành cho Khách hàng</p>
                            <ul className="mt-2.5 space-y-2 text-xs text-gray-300">
                                <li>
                                    <Link to="/terms-of-use" className="transition-colors hover:text-white">
                                        Điều khoản sử dụng cho khách hàng
                                    </Link>
                                </li>
                                <li>
                                    <Link to="/ticket-policy" className="transition-colors hover:text-white">
                                        Chính sách mua vé
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        <div>
                            <p className="font-semibold text-white">Dành cho Ban Tổ Chức</p>
                            <ul className="mt-2.5 space-y-2 text-xs text-gray-300">
                                <li>
                                    <Link to="/organizer-terms" className="transition-colors hover:text-white">
                                        Điều khoản sử dụng cho ban tổ chức
                                    </Link>
                                </li>
                                <li>
                                    <Link to="/organizer/register" className="transition-colors hover:text-white">
                                        Đăng ký Ban Tổ Chức
                                    </Link>
                                </li>
                                <li>
                                    <Link to="/forum" className="transition-colors hover:text-white">
                                        Diễn đàn cộng đồng
                                    </Link>
                                </li>
                            </ul>
                        </div>
                    </div>

                    {/* Cột 3: Về chúng tôi & Chính sách */}
                    <div>
                        <p className="font-semibold text-white">Về {brandName}</p>
                        <ul className="mt-2.5 space-y-2 text-xs text-gray-300">
                            <li>
                                <Link to="/events" className="transition-colors hover:text-white">
                                    Khám phá sự kiện
                                </Link>
                            </li>
                            <li>
                                <Link to="/privacy-policy" className="transition-colors hover:text-white">
                                    Chính sách bảo mật thông tin
                                </Link>
                            </li>
                            <li>
                                <Link to="/dispute-resolution" className="transition-colors hover:text-white">
                                    Cơ chế giải quyết tranh chấp, khiếu nại
                                </Link>
                            </li>
                            <li>
                                <Link to="/refund-policy" className="transition-colors hover:text-white">
                                    Chính sách đổi trả và kiểm hàng
                                </Link>
                            </li>
                            <li>
                                <Link to="/payment-security-policy" className="transition-colors hover:text-white">
                                    Chính sách bảo mật thanh toán
                                </Link>
                            </li>
                            <li className="transition-colors hover:text-white">
                                Phương thức thanh toán: Ví điện tử VTicket, SePay
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* Thanh đáy */}
            <div className="bg-[#272A32]">
                <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-4 py-5 text-xs text-gray-400 sm:flex-row sm:items-center sm:px-6 lg:px-8">
                    <div>
                        <p className="text-sm font-bold text-white">{brandName}</p>
                        <p className="mt-0.5">Nền tảng quản lý và phân phối vé sự kiện trực tuyến</p>
                    </div>
                    <p>&copy; {new Date().getFullYear()} {brandName}. All rights reserved.</p>
                </div>
            </div>
        </footer>
    );
}

export default Footer;
