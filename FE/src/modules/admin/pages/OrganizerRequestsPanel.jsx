import { useState, useEffect, useCallback } from "react";
import {
    getOrganizerRequestStats,
    getOrganizerRequests,
    getOrganizerRequestById,
    approveOrganizerRequest,
    rejectOrganizerRequest,
} from "../services/organizerRequestService";
import OrganizerRequestStats from "../organizerRequests/components/OrganizerRequestStats";
import OrganizerRequestToolbar from "../organizerRequests/components/OrganizerRequestToolbar";
import OrganizerRequestTable from "../organizerRequests/components/OrganizerRequestTable";
import OrganizerRequestDetailModal from "../organizerRequests/modals/OrganizerRequestDetailModal";
import OrganizerRequestApproveModal from "../organizerRequests/modals/OrganizerRequestApproveModal";
import OrganizerRequestRejectModal from "../organizerRequests/modals/OrganizerRequestRejectModal";
import Pagination from "../../../components/common/Pagination";
import { useAlert } from "../../../contexts/AlertContext";
import ImagePreviewModal from "../../../components/common/ImagePreviewModal";
import { useDefaultPageSize } from "../../../hooks/useDefaultPageSize";
import useDebouncedValue from "../../../hooks/useDebouncedValue";

export default function OrganizerRequestsPanel({ onPendingChange }) {
    // Data states
    const [requests, setRequests] = useState([]);
    const [stats, setStats] = useState({
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
        cancelled: 0,
    });

    // Filter & Pagination states
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const limit = useDefaultPageSize();
    const [statusFilter, setStatusFilter] = useState("");
    const [searchInput, setSearchInput] = useState("");
    // Tìm kiếm tức thời: chờ người dùng ngừng gõ rồi mới gọi API.
    const keyword = useDebouncedValue(searchInput.trim(), 400);

    // Loading & Alert states
    const [loading, setLoading] = useState(true);
    const [statsLoading, setStatsLoading] = useState(true);
    const { showAlert } = useAlert();

    // Modal states
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);

    // Approve modal states
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [targetApproveReq, setTargetApproveReq] = useState(null);
    const [approving, setApproving] = useState(false);

    // Reject modal states
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [targetRejectReq, setTargetRejectReq] = useState(null);
    const [rejectReason, setRejectReason] = useState("");
    const [rejectError, setRejectError] = useState("");
    const [rejecting, setRejecting] = useState(false);

    // Zoom image modal state
    const [zoomedImage, setZoomedImage] = useState(null);

    const showAlertLocal = useCallback(
        (variant, title, message) => {
            showAlert(variant, message, { title });
        },
        [showAlert]
    );

    // Fetch stats
    const fetchStats = useCallback(async () => {
        try {
            setStatsLoading(true);
            const res = await getOrganizerRequestStats();
            if (res?.data) {
                setStats(res.data);
                onPendingChange?.(res.data.pending ?? 0);
            }
        } catch (err) {
            console.error("Fetch stats error:", err);
        } finally {
            setStatsLoading(false);
        }
    }, [onPendingChange]);

    // Fetch requests list
    const fetchRequests = useCallback(async () => {
        try {
            setLoading(true);
            const res = await getOrganizerRequests({
                page,
                limit,
                status: statusFilter,
                keyword,
            });

            if (res?.data) {
                const list = res.data.requests || res.data.items || [];
                setRequests(list);
                if (res.data.pagination) {
                    setTotalPages(res.data.pagination.totalPages || 1);
                }
            }
        } catch (err) {
            console.error("Fetch requests error:", err);
            showAlertLocal("error", "Lỗi tải dữ liệu", err.message || "Không thể tải danh sách đơn đăng ký");
        } finally {
            setLoading(false);
        }
    }, [page, limit, statusFilter, keyword, showAlertLocal]);

    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    useEffect(() => {
        fetchRequests();
    }, [fetchRequests]);

    // Tìm kiếm tức thời: quay về trang 1 khi từ khóa thay đổi
    useEffect(() => {
        setPage(1);
        // Chỉ phản ứng khi từ khóa (đã debounce) đổi giá trị.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [keyword]);

    const handleResetFilters = () => {
        setSearchInput("");
        setStatusFilter("");
        setPage(1);
    };

    // Open detail modal
    const handleViewDetail = async (reqId) => {
        setShowDetailModal(true);
        setDetailLoading(true);
        try {
            const res = await getOrganizerRequestById(reqId);
            setSelectedRequest(res.data);
        } catch (err) {
            showAlertLocal("error", "Lỗi", err.message || "Không thể tải chi tiết đơn đăng ký");
            setShowDetailModal(false);
        } finally {
            setDetailLoading(false);
        }
    };

    // Open Approve confirm
    const handleOpenApprove = (req) => {
        setTargetApproveReq(req);
        setShowApproveModal(true);
    };

    // Submit Approve
    const handleConfirmApprove = async () => {
        if (!targetApproveReq) return;
        setApproving(true);
        try {
            await approveOrganizerRequest(targetApproveReq.id);
            showAlertLocal(
                "success",
                "Thành công",
                `Đã phê duyệt đơn đăng ký của "${targetApproveReq.organizationName}". Tài khoản đã được nâng cấp lên Ban Tổ Chức!`
            );
            setShowApproveModal(false);
            setShowDetailModal(false);
            setTargetApproveReq(null);
            fetchStats();
            fetchRequests();
        } catch (err) {
            showAlertLocal("error", "Phê duyệt thất bại", err.message || "Đã xảy ra lỗi khi duyệt đơn");
        } finally {
            setApproving(false);
        }
    };

    // Open Reject modal
    const handleOpenReject = (req) => {
        setTargetRejectReq(req);
        setRejectReason("");
        setRejectError("");
        setShowRejectModal(true);
    };

    // Submit Reject
    const handleConfirmReject = async (e) => {
        e.preventDefault();
        if (!rejectReason.trim()) {
            setRejectError("Vui lòng nhập lý do từ chối đơn đăng ký");
            return;
        }
        if (rejectReason.trim().length < 5) {
            setRejectError("Lý do từ chối phải có tối thiểu 5 ký tự");
            return;
        }

        setRejecting(true);
        setRejectError("");
        try {
            await rejectOrganizerRequest(targetRejectReq.id, rejectReason.trim());
            showAlertLocal(
                "success",
                "Đã từ chối đơn",
                `Đã từ chối đơn đăng ký của "${targetRejectReq.organizationName}". Hệ thống đã gửi email giải thích lý do tới người nộp.`
            );
            setShowRejectModal(false);
            setShowDetailModal(false);
            setTargetRejectReq(null);
            fetchStats();
            fetchRequests();
        } catch (err) {
            setRejectError(err.message || "Đã xảy ra lỗi khi từ chối đơn");
        } finally {
            setRejecting(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* 1. THẺ THỐNG KÊ */}
            <OrganizerRequestStats stats={stats} loading={statsLoading} />

            {/* 2. THANH TÌM KIẾM & BỘ LỌC + 3. BẢNG DANH SÁCH & PHÂN TRANG */}
            <div className="rounded-2xl border border-gray-200/80 bg-white shadow-sm overflow-hidden">
                <OrganizerRequestToolbar
                    searchInput={searchInput}
                    onSearchInputChange={(value) => {
                        setSearchInput(value);
                        setPage(1);
                    }}
                    statusFilter={statusFilter}
                    onStatusFilterChange={(val) => {
                        setStatusFilter(val);
                        setPage(1);
                    }}
                    onResetFilters={handleResetFilters}
                />

                <OrganizerRequestTable
                    requests={requests}
                    loading={loading}
                    currentPage={page}
                    pageSize={limit}
                    onViewDetail={handleViewDetail}
                    onOpenApprove={handleOpenApprove}
                    onOpenReject={handleOpenReject}
                />

                <Pagination
                    page={page}
                    totalPages={totalPages}
                    onPageChange={(newPage) => setPage(newPage)}
                />
            </div>

            {/* 4. MODAL CHI TIẾT */}
            <OrganizerRequestDetailModal
                show={showDetailModal}
                onClose={() => setShowDetailModal(false)}
                request={selectedRequest}
                loading={detailLoading}
                onOpenApprove={handleOpenApprove}
                onOpenReject={handleOpenReject}
                onZoomImage={setZoomedImage}
            />

            {/* 5. MODAL XÁC NHẬN PHÊ DUYỆT */}
            <OrganizerRequestApproveModal
                show={showApproveModal}
                onClose={() => setShowApproveModal(false)}
                targetRequest={targetApproveReq}
                onConfirmApprove={handleConfirmApprove}
                approving={approving}
            />

            {/* 6. MODAL TỪ CHỐI */}
            <OrganizerRequestRejectModal
                show={showRejectModal}
                onClose={() => setShowRejectModal(false)}
                targetRequest={targetRejectReq}
                rejectReason={rejectReason}
                onRejectReasonChange={setRejectReason}
                rejectError={rejectError}
                onConfirmReject={handleConfirmReject}
                rejecting={rejecting}
            />

            {/* 7. MODAL PHÓNG TO ẢNH TÀI LIỆU (DÙNG CHUNG) */}
            <ImagePreviewModal
                src={zoomedImage}
                title="Tài liệu đính kèm"
                onClose={() => setZoomedImage(null)}
            />
        </div>
    );
}