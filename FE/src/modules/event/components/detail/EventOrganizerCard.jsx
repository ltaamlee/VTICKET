import { Building2, CheckCircle2, Globe } from "lucide-react";

/**
 * EventOrganizerCard - Hiển thị hồ sơ chi tiết của Ban tổ chức sự kiện.
 * Không render email/phone/address vì các thông tin này đã nằm trong phần mô tả sự kiện.
 */
export default function EventOrganizerCard({ organizer }) {
    if (!organizer) return null;

    const organizerName =
        organizer.name ||
        organizer.fullName ||
        organizer.username ||
        "Ban tổ chức";
    const avatarInitial = organizerName.trim().charAt(0).toUpperCase();

    return (
        <div>
            <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Building2 className="h-5 w-5 text-blue-600" />
                Về Ban tổ chức
            </h2>

            <div className="flex flex-col sm:flex-row items-start gap-5">
                <div className="h-20 w-20 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-2xl font-black shrink-0 overflow-hidden shadow-xs">
                    {organizer.logo ? (
                        <img
                            src={organizer.logo}
                            alt={organizerName}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        avatarInitial
                    )}
                </div>

                <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900">{organizerName}</h3>
                        {organizer.isVerified && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-600/20">
                                <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />
                                Đã xác minh
                            </span>
                        )}
                    </div>

                    {organizer.description ? (
                        <p className="text-sm text-slate-600 leading-relaxed">
                            {organizer.description}
                        </p>
                    ) : (
                        <p className="text-xs text-slate-400 italic">
                            Chưa có thông tin giới thiệu chi tiết về đơn vị tổ chức.
                        </p>
                    )}

                    {organizer.website && (
                        <div className="pt-1 flex items-center gap-2 text-xs text-slate-600">
                            <Globe className="h-4 w-4 text-blue-600 shrink-0" />
                            <a
                                href={organizer.website.startsWith("http") ? organizer.website : `https://${organizer.website}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-blue-600 hover:underline truncate font-medium"
                            >
                                {organizer.website}
                            </a>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
