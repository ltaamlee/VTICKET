import { Link } from "react-router-dom";

const inputClass =
    "mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-1 focus:ring-blue-600/30";

/**
 * Khối thông tin người mua (chỉ đọc trên trang thành công, chỉnh sửa được khi thanh toán).
 *
 * @param {Object} props
 * @param {boolean} [props.editable]
 * @param {Object|null} props.profile
 * @param {Object} props.buyerForm
 * @param {(updater: (prev: Object) => Object) => void} [props.onChange]
 * @param {string} [props.profileError]
 * @param {() => void} [props.onRetry]
 */
export default function OrderBuyerInfoCard({
    editable = false,
    profile,
    buyerForm,
    onChange,
    profileError = "",
    onRetry,
}) {
    const fields = [
        { id: "fullName", label: "Họ và tên", type: "text", placeholder: "Nhập họ và tên", span: false },
        { id: "phone", label: "Số điện thoại", type: "tel", placeholder: "Nhập số điện thoại", span: false },
        { id: "email", label: "Email nhận vé", type: "email", placeholder: "Nhập email", span: true },
    ];

    return (
        <section>
            <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Thông tin người mua</h2>
                {editable && (
                    <Link to="/profile" className="text-sm font-medium text-blue-600 hover:text-blue-700">
                        Chỉnh sửa hồ sơ
                    </Link>
                )}
            </div>

            {profileError ? (
                <div className="mt-4 text-sm text-rose-600">
                    <p role="alert">{profileError}</p>
                    {onRetry && (
                        <button type="button" onClick={onRetry} className="mt-2 font-semibold underline">
                            Thử tải lại
                        </button>
                    )}
                </div>
            ) : !profile ? (
                <p className="mt-4 text-sm text-slate-500">Đang tải thông tin cá nhân...</p>
            ) : editable ? (
                <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                    {fields.map((field) => (
                        <div key={field.id} className={field.span ? "sm:col-span-2" : ""}>
                            <label htmlFor={`buyer-${field.id}`} className="block text-xs font-semibold text-slate-700">
                                {field.label} <span className="text-rose-500">*</span>
                            </label>
                            <input
                                id={`buyer-${field.id}`}
                                type={field.type}
                                value={buyerForm[field.id]}
                                placeholder={field.placeholder}
                                onChange={(e) =>
                                    onChange?.((prev) => ({ ...prev, [field.id]: e.target.value }))
                                }
                                className={inputClass}
                            />
                        </div>
                    ))}
                </div>
            ) : (
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                        <dt className="text-xs font-semibold text-slate-500">Họ và tên</dt>
                        <dd className="mt-0.5 font-medium text-slate-900">{buyerForm.fullName || "—"}</dd>
                    </div>
                    <div>
                        <dt className="text-xs font-semibold text-slate-500">Số điện thoại</dt>
                        <dd className="mt-0.5 font-medium text-slate-900">{buyerForm.phone || "—"}</dd>
                    </div>
                    <div className="sm:col-span-2">
                        <dt className="text-xs font-semibold text-slate-500">Email nhận vé</dt>
                        <dd className="mt-0.5 font-medium text-slate-900">{buyerForm.email || "—"}</dd>
                    </div>
                </dl>
            )}
        </section>
    );
}
