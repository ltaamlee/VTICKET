import { Link } from "react-router-dom";
import {
    ArrowDownToLine,
    ArrowUpFromLine,
    CircleAlert,
    CreditCard,
    ScanSearch,
    TicketCheck,
    Wallet,
} from "lucide-react";

const currency = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
});

function FinanceTile({ icon: Icon, label, value, hint, tone = "blue", to }) {
    const tones = {
        blue: "bg-blue-50 text-blue-700",
        emerald: "bg-emerald-50 text-emerald-700",
        amber: "bg-amber-50 text-amber-700",
        rose: "bg-rose-50 text-rose-700",
        slate: "bg-slate-100 text-slate-600",
    };

    const content = (
        <div className="flex h-full min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-blue-200 hover:shadow-sm">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tones[tone] || tones.blue}`}>
                <Icon size={17} aria-hidden="true" />
            </span>
            <div className="min-w-0">
                <p className="truncate text-[11px] font-medium uppercase tracking-wide text-slate-500" title={label}>
                    {label}
                </p>
                <p className="mt-0.5 truncate text-lg font-bold text-slate-900" title={String(value)}>
                    {value}
                </p>
                {hint && <p className="mt-0.5 truncate text-[11px] text-slate-500">{hint}</p>}
            </div>
        </div>
    );

    return to ? (
        <Link to={to} className="block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            {content}
        </Link>
    ) : (
        content
    );
}

/**
 * FinanceOverview - Tổng quan tài chính: tách rõ tiền nạp ví và tiền mua vé,
 * không cộng trùng doanh thu, không hiển thị số dư ví như doanh thu.
 */
export default function FinanceOverview({ finance }) {
    if (!finance) return null;
    const { topup, ticketPayment, withdraw, reconciliation } = finance;

    return (
        <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <FinanceTile
                    icon={Wallet}
                    label="Nạp ví (thành công)"
                    value={currency.format(topup?.amount || 0)}
                    hint={`${topup?.count || 0} giao dịch · không tính vào doanh thu`}
                    tone="emerald"
                    to="/admin/withdrawals"
                />
                <FinanceTile
                    icon={TicketCheck}
                    label="Thanh toán vé bằng ví"
                    value={currency.format(ticketPayment?.amount || 0)}
                    hint={`${ticketPayment?.count || 0} giao dịch trừ ví`}
                    tone="blue"
                />
                <FinanceTile
                    icon={ArrowUpFromLine}
                    label="Rút tiền đang xử lý"
                    value={String(withdraw?.processing || 0)}
                    hint="Yêu cầu chờ duyệt / đang chi trả"
                    tone="amber"
                    to="/admin/withdrawals"
                />
                <FinanceTile
                    icon={ArrowDownToLine}
                    label="Rút tiền thất bại"
                    value={String(withdraw?.failed || 0)}
                    hint="Đã từ chối hoặc lỗi chi trả"
                    tone="rose"
                    to="/admin/withdrawals"
                />
                <FinanceTile
                    icon={CreditCard}
                    label="Thanh toán thất bại"
                    value={String(reconciliation?.paymentFailed || 0)}
                    hint="Giao dịch cổng thanh toán lỗi"
                    tone="slate"
                />
                <FinanceTile
                    icon={ScanSearch}
                    label="Cần đối soát SePay"
                    value={String(reconciliation?.sepayReview || 0)}
                    hint="Giao dịch chờ kiểm tra thủ công"
                    tone={reconciliation?.sepayReview ? "rose" : "slate"}
                />
            </div>

            <p className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-[11px] leading-relaxed text-slate-500">
                <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                    Tiền nạp ví là số dư cá nhân của người dùng, không phải doanh thu nền tảng và không được
                    cộng trùng với tiền thanh toán vé. Admin chỉ theo dõi và đối soát giao dịch, không thay đổi
                    số dư ví.
                </span>
            </p>
        </div>
    );
}
