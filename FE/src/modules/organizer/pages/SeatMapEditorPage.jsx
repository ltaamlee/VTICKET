import { useCallback, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { useAlert } from "../../../contexts/AlertContext";
import { Alert } from "../../../components/common/Arlet";
import Button from "../../../components/common/button/Button";
import PageHeader from "../../../components/common/PageHeader";
import useSeatMaps from "../seatmaps/editor/hooks/useSeatMaps";
import SeatMapEditor from "../seatmaps/editor/SeatMapEditor";
import { notifySeatMapsChanged } from "../seatmaps/seatMapSync";

function SeatMapEditorPage() {
    const navigate = useNavigate();
    const { seatMapId } = useParams();
    const { showAlert } = useAlert();

    const handleAlert = useCallback(
        (type, message) => {
            showAlert(type, message);
        },
        [showAlert]
    );

    const seatMaps = useSeatMaps({ onAlert: handleAlert });
    const {
        loading,
        seatMaps: maps,
        editorOpen,
        saving,
        handleSave,
        openCreate,
        openEdit,
    } = seatMaps;
    const seatMapExists = maps.some(
        (item) => String(item.id) === seatMapId
    );

    useEffect(() => {
        if (loading || editorOpen) return;

        if (!seatMapId) {
            openCreate();
            return;
        }

        const seatMap = maps.find((item) => String(item.id) === seatMapId);
        if (!seatMap) return;
        openEdit(seatMap);
    }, [
        editorOpen,
        loading,
        maps,
        navigate,
        openCreate,
        openEdit,
        seatMapId,
    ]);

    const handleClose = () => {
        navigate("/organizer/events?tab=seat-maps");
    };

    const handleSaveSeatMap = async (payload) => {
        const saved = await handleSave(payload);
        if (saved) {
            notifySeatMapsChanged();
            navigate("/organizer/events?tab=seat-maps");
        }
    };

    return (
        <div className="flex h-[calc(100vh-24px)] min-h-[480px] flex-col gap-2 overflow-hidden">
            <div className="flex shrink-0 items-center gap-3">
                <Button
                    variant="secondary"
                    onClick={handleClose}
                    className="!px-3"
                    aria-label="Quay lại quản lý sơ đồ ghế"
                >
                    <ArrowLeft size={18} />
                </Button>
                <PageHeader
                    title={seatMapId ? "Thiết kế sơ đồ ghế" : "Tạo sơ đồ ghế"}
                    description="Bố trí khu vực, ghế và lối đi cho sơ đồ chỗ ngồi của sự kiện."
                />
            </div>

            {loading ? (
                <div className="flex flex-1 items-center justify-center rounded-xl border border-gray-200 bg-white text-sm text-gray-500">
                    Đang tải sơ đồ ghế...
                </div>
            ) : seatMapId && !seatMapExists ? (
                <div className="flex-1 overflow-auto">
                    <Alert variant="warning">
                        Không tìm thấy sơ đồ ghế cần chỉnh sửa.
                    </Alert>
                </div>
            ) : !editorOpen ? (
                <div className="flex flex-1 items-center justify-center rounded-xl border border-gray-200 bg-white text-sm text-gray-500">
                    Đang chuẩn bị trình thiết kế...
                </div>
            ) : (
                <div className="min-h-0 flex-1">
                    <SeatMapEditor
                        seatMap={seatMaps.editingSeatMap}
                        saving={saving}
                        onClose={handleClose}
                        onSave={handleSaveSeatMap}
                        onAlert={handleAlert}
                    />
                </div>
            )}
        </div>
    );
}

export default SeatMapEditorPage;
