/**
 * Cột tóm tắt đơn hàng: mã đơn, số vé, tổng tiền và khu vực hành động.
 */
export default function OrderSummaryCard({ order, totalTickets, children }) {
    return (
        <div className="lg:sticky lg:top-24">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Tóm tắt đơn hàng
            </h2>

            <dl className="mt-3 space-y-3 border-y border-slate-200 py-4 text-sm">
                {order.orderCode && (
                    <div className="flex items-start justify-between gap-3">
                        <dt className="text-slate-500">Mã đơn hàng</dt>
                        <dd className="break-all text-right font-mono font-semibold text-slate-900">
                            {order.orderCode}
                        </dd>
                    </div>
                )}
                <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Số lượng vé</dt>
                    <dd className="font-semibold text-slate-900">{totalTickets} vé</dd>
                </div>

                <div className="flex items-baseline justify-between border-t border-slate-100 pt-3 text-base font-bold text-slate-900">
                    <dt>Tổng thanh toán</dt>
                    <dd className="text-lg text-blue-600">
                        {Number(order.totalAmount || 0).toLocaleString("vi-VN")} đ
                    </dd>
                </div>
            </dl>

            {children && <div className="mt-5 space-y-4">{children}</div>}
        </div>
    );
}
