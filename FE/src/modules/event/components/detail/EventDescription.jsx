import { Mail, Phone, Info } from "lucide-react";

import RichText from "../../../../components/common/editor/RichText";

/**
 * EventDescription - Hiển thị nội dung mô tả chi tiết sự kiện.
 * Thông tin liên hệ chỉ được tự thêm khi description chưa nhắc đến email/phone
 * đó, tránh trường hợp organizer đã ghi vào mô tả thì bị lặp lần 2.
 */
export default function EventDescription({ description, contactEmail, contactPhone }) {
    const html = description || "";
    const lowerHtml = html.toLowerCase();
    const showEmail = Boolean(contactEmail) && !lowerHtml.includes(contactEmail.toLowerCase());
    const showPhone = Boolean(contactPhone) && !lowerHtml.includes(contactPhone.toLowerCase());
    const showContact = showEmail || showPhone;

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <Info className="h-5 w-5 text-blue-600" />
                    Thông tin chi tiết sự kiện
                </h2>

                {html ? (
                    <RichText
                        html={html}
                        className="text-slate-700 text-sm sm:text-base"
                    />
                ) : (
                    <p className="text-slate-400 italic text-sm">
                        Chưa có mô tả chi tiết cho sự kiện này.
                    </p>
                )}
            </div>

            {showContact && (
                <div>
                    <h3 className="text-base font-bold text-slate-900 mb-3">
                        Hỗ trợ & Thông tin liên hệ
                    </h3>
                    <div className="flex flex-wrap gap-6 text-sm text-slate-800">
                        {showEmail && (
                            <div className="flex items-center gap-2">
                                <Mail className="h-4 w-4 text-blue-600" />
                                <a href={`mailto:${contactEmail}`} className="hover:underline font-medium text-blue-600">
                                    {contactEmail}
                                </a>
                            </div>
                        )}
                        {showPhone && (
                            <div className="flex items-center gap-2">
                                <Phone className="h-4 w-4 text-blue-600" />
                                <a href={`tel:${contactPhone}`} className="hover:underline font-medium text-blue-600">
                                    {contactPhone}
                                </a>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
