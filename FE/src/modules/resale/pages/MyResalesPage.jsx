import { useCallback, useEffect, useState } from "react";

import { Alert } from "../../../components/common/Arlet";
import { TableState } from "../../../components/common/table/TableState";
import Toolbar from "../../../components/common/toolbar/Toolbar";
import SelectFilter from "../../../components/common/toolbar/SelectFilter";
import Pagination from "../../../components/common/Pagination";
import { RESALE_STATUS_OPTIONS } from "../components/ResaleTable";
import MyListingRow from "../components/MyListingRow";
import { listMyPurchases, listMyResales } from "../services/resaleService";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";

/**
 * MyResalesPage - Danh sách tin bán lại của tôi (người bán) và vé đã mua lại
 * (người mua). Dùng lại API /resales/mine và /resales/purchases có sẵn.
 */
export default function MyResalesPage() {
    const PAGE_SIZE = useDefaultPageSize();
    const [mode, setMode] = useState("selling");
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const res =
                mode === "selling"
                    ? await listMyResales({ page, pageSize: PAGE_SIZE, status })
                    : await listMyPurchases({ page, pageSize: PAGE_SIZE });
            setData(res?.data || null);
        } catch (err) {
            setError(err.message || "Không thể tải danh sách vé bán lại");
            setData(null);
        } finally {
            setLoading(false);
        }
    }, [mode, status, page, PAGE_SIZE]);

    useEffect(() => {
        load();
    }, [load]);

    const listings = data?.listings || [];

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Vé bán lại của tôi</h1>
                <p className="mt-1 text-sm text-gray-500">
                    Theo dõi tin bạn đăng bán và các vé bạn đã mua lại.
                </p>
            </div>

            <Toolbar
                onReset={() => {
                    setMode("selling");
                    setStatus("");
                    setPage(1);
                }}
            >
                <SelectFilter
                    value={mode}
                    onChange={(value) => {
                        setMode(value);
                        setStatus("");
                        setPage(1);
                    }}
                    placeholder="Tin tôi đăng bán"
                    options={[{ value: "bought", label: "Vé tôi đã mua lại" }]}
                />
                {mode === "selling" && (
                    <SelectFilter
                        value={status}
                        onChange={(value) => {
                            setStatus(value);
                            setPage(1);
                        }}
                        placeholder="Tất cả trạng thái"
                        options={RESALE_STATUS_OPTIONS}
                    />
                )}
            </Toolbar>

            {error && <Alert variant="error">{error}</Alert>}

            {loading ? (
                <div className="space-y-4">
                    {[0, 1, 2].map((index) => (
                        <div
                            key={index}
                            className="h-28 animate-pulse rounded-xl border border-gray-200 bg-white"
                        />
                    ))}
                </div>
            ) : listings.length === 0 ? (
                <div className="rounded-xl border border-gray-200 bg-white">
                    <TableState
                        state="empty"
                        title={mode === "selling" ? "Bạn chưa đăng bán vé nào" : "Bạn chưa mua lại vé nào"}
                        description={
                            mode === "selling"
                                ? "Vào sàn vé bán lại để đăng bán vé bạn đang sở hữu."
                                : "Các vé mua lại thành công sẽ xuất hiện tại đây."
                        }
                    />
                </div>
            ) : (
                <div className="space-y-3">
                    {listings.map((listing) => (
                        <MyListingRow key={listing.id} listing={listing} mode={mode} />
                    ))}
                </div>
            )}

            {data?.pagination?.totalPages > 1 && (
                <Pagination page={page} totalPages={data.pagination.totalPages} onPageChange={setPage} />
            )}
        </div>
    );
}
