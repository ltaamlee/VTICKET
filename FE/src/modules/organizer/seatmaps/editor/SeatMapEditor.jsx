import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    Save,
    Magnet,
    MousePointer2,
    Hand,
    Eye,
    ZoomIn,
    ZoomOut,
    Maximize2,
    Focus,
    Ruler,
    Undo2,
    Redo2,
    Copy,
    CopyPlus,
    ClipboardPaste,
    Scissors,
    Lock,
    LockOpen,
    Trash,
    X,
} from "lucide-react";

import Button from "../../../../components/common/button/Button";
import SeatMapPreview from "../../seatmaps/components/SeatMapPreview";
import SeatMapCanvas from "./canvas/SeatMapCanvas";
import SeatMapSidebar from "./components/SeatMapSidebar";
import ZonePropertiesPanel from "./components/ZonePropertiesPanel";
import CanvasArrangeToolbar from "./components/CanvasArrangeToolbar";
import useSeatMapEditor from "./hooks/useSeatMapEditor";
import { GRID_SIZE } from "../../../../constants/seatmapConstants";
import {
    blockSeatCell,
    removeSeatCell,
    restoreSeatCell,
    unblockSeatCell,
} from "../../../../utils/seats/seatLayout";

/**
 * Phím tắt:
 *   Ctrl+C                 Copy khu vực
 *   Ctrl+V                 Dán khu vực
 *   Ctrl+D                 Nhân bản khu vực
 *   Delete                 Xóa khu vực
 *   Ctrl+Z                 Undo
 *   Ctrl+Y                 Redo
 *   Ctrl+Shift+Z           Redo
 *   Ctrl+Shift+A           Chọn tất cả
 *   Escape                 Bỏ chọn
 *   Ctrl+G                 Gom nhóm
 *   Ctrl+Shift+G           Bỏ nhóm
 *   Ctrl+Shift+U           Gộp khối (Union)
 *   Ctrl+Shift+S           Tách khối
 */
function SeatMapEditor({
    open = true,
    seatMap = null,
    onClose,
    onSave,
    onAlert,
    saving = false,
}) {
    const [previewOpen, setPreviewOpen] = useState(false);
    const [status, setStatus] = useState(seatMap?.status || "DRAFT");
    const [name, setName] = useState(seatMap?.name || "");

    /**
     * Công cụ thao tác trên lưới ghế:
     * none   : Chỉ xem / kéo thả khu vực
     * block  : Khóa ghế, không bán vé
     * remove : Xóa ô ghế, tạo hàng so le
     */
    const [seatTool, setSeatTool] = useState("none");

    const editor = useSeatMapEditor({ seatMap });

    // Theo dõi thay đổi để cảnh báo khi đóng / quay lại.
    const [dirty, setDirty] = useState(false);
    const savedSnapshotRef = useRef(null);

    useEffect(() => {
        savedSnapshotRef.current = JSON.stringify({
            name: seatMap?.name || "",
            status: seatMap?.status || "DRAFT",
            canvasWidth: seatMap?.canvasWidth || 900,
            canvasHeight: seatMap?.canvasHeight || 600,
            zones: seatMap?.zones || [],
        });
        setDirty(false);
    }, [seatMap]);

    const handleRequestClose = useCallback(() => {
        if (dirty && !window.confirm(
            "Sơ đồ có thay đổi chưa lưu. Bạn có chắc muốn quay lại không?"
        )) {
            return;
        }

        onClose?.();
    }, [dirty, onClose]);

    const {
        zones,
        selectedZone,
        selectedZoneIds,
        selectedZones,
        selectZone,
        clearSelection,
        selectAllZones,
        selectZonesInRect,
        updateZone,
        updateZones,
        addZone,
        removeZone,
        removeSelectedZones,
        canvasWidth,
        setCanvasWidth,
        canvasHeight,
        setCanvasHeight,
        showGrid,
        setShowGrid,
        snapToGrid,
        setSnapToGrid,
        panMode,
        setPanMode,
        viewportRef,
        totalSeats,
        undo,
        redo,
        canUndo,
        canRedo,
        pushHistory,
        recordHistory,
        copyZone,
        pasteZone,
        duplicateZone,
        duplicateZoneById,
        copyWholeMap,
        pasteWholeMap,
        groupSelection,
        ungroupSelection,
        alignSelection,
        distributeSelection,
        reorderSelection,
        flipSelection,
        rotateSelection,
        combineSelection,
        splitSelection,
    } = editor;

    // Theo dõi thay đổi để cảnh báo khi đóng / quay lại
    // (phải đặt SAU khi destructured zones/canvasWidth/canvasHeight).
    const currentSnapshot = useMemo(
        () =>
            JSON.stringify({
                name,
                status,
                canvasWidth,
                canvasHeight,
                zones,
            }),
        [name, status, canvasWidth, canvasHeight, zones]
    );

    useEffect(() => {
        if (savedSnapshotRef.current === null) return;
        setDirty(currentSnapshot !== savedSnapshotRef.current);
    }, [currentSnapshot]);

    // ===== DUPLICATE ZONE =====

    const handleDuplicateById = useCallback(
        (zoneId) => {
            duplicateZoneById(zoneId);
        },
        [duplicateZoneById]
    );

    // ===== TOOLBAR ACTIONS =====

    const toggleZoneLock = useCallback(() => {
        if (selectedZones.length === 0) return;

        const willLock = selectedZones.some((zone) => !zone.isLocked);

        recordHistory();
        updateZones(
            Object.fromEntries(
                selectedZones.map((zone) => [
                    zone.id,
                    { isLocked: willLock },
                ])
            )
        );
    }, [selectedZones, recordHistory, updateZones]);

    const cutSelection = useCallback(() => {
        if (selectedZoneIds.length === 0) return;

        copyZone();
        removeSelectedZones();
    }, [selectedZoneIds, copyZone, removeSelectedZones]);

    const handleViewportReady = useCallback((viewport) => {
        viewportRef.current = viewport;
    }, [viewportRef]);

    // Zoom / Pan phím tắt (Ctrl+=, Ctrl+-, Ctrl+0).
    useEffect(() => {
        const handleKeyDown = (event) => {
            const tag = event.target?.tagName;

            if (
                tag === "INPUT" ||
                tag === "SELECT" ||
                tag === "TEXTAREA"
            ) {
                return;
            }

            const meta = event.ctrlKey || event.metaKey;
            const vp = viewportRef.current;

            if (!meta || !vp) return;

            if (event.key === "=" || event.key === "+") {
                event.preventDefault();
                vp.zoomIn();
            } else if (event.key === "-") {
                event.preventDefault();
                vp.zoomOut();
            } else if (event.key === "0") {
                event.preventDefault();
                vp.fitToScreen();
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () =>
            window.removeEventListener("keydown", handleKeyDown);
    }, [viewportRef]);

    // ===== PROPERTY PANEL =====

    /** Cập nhật thuộc tính từ panel: ghi 1 bước undo cho mỗi thay đổi. */
    const handlePropertyChange = useCallback(
        (zoneId, patch, options) => {
            recordHistory();

            if (options?.allSelected && selectedZoneIds.length > 1) {
                const idSet = new Set(selectedZoneIds);

                updateZones(
                    Object.fromEntries(
                        zones
                            .filter((z) => idSet.has(z.id))
                            .map((z) => [z.id, patch])
                    )
                );
                return;
            }

            updateZone(zoneId, patch);
        },
        [recordHistory, updateZones, updateZone, zones, selectedZoneIds]
    );

    // ===== SEAT CELL OPERATIONS =====

    /**
     * Xử lý thao tác trên một ô ghế.
     *
     * Zone đã khóa thì không cho phép chỉnh sửa ghế.
     * Ô đã xóa có thể được khôi phục bằng cách bấm trực tiếp.
     */
    const handleSeatCellClick = useCallback(
        (zone, cell) => {
            if (seatTool === "none") return;

            // Không cho phép chỉnh sửa ghế trong Zone đã khóa.
            if (zone.isLocked) {
                onAlert?.(
                    "warning",
                    "Khu vực đang bị khóa. Hãy mở khóa trước khi chỉnh sửa ghế."
                );
                return;
            }

            if (seatTool.startsWith("type:") && !cell.removed) {
                const seatType = seatTool.slice(5);
                const prevTypes =
                    zone.seatTypes &&
                    typeof zone.seatTypes === "object"
                        ? zone.seatTypes
                        : {};
                const nextTypes = { ...prevTypes };

                if (seatType === "STANDARD") {
                    delete nextTypes[cell.key];
                } else {
                    nextTypes[cell.key] = seatType;
                }

                recordHistory();
                updateZone(zone.id, { seatTypes: nextTypes });
                return;
            }

            const blockedSeats = zone.blockedSeats || [];
            const removedSeats = zone.removedSeats || [];

            // Khôi phục ô ghế đã xóa.
            if (cell.removed) {
                recordHistory();
                updateZone(
                    zone.id,
                    restoreSeatCell(
                        blockedSeats,
                        removedSeats,
                        cell.key
                    )
                );
                return;
            }

            // Khóa / mở khóa ghế.
            if (seatTool === "block") {
                const next = cell.blocked
                    ? unblockSeatCell(
                          blockedSeats,
                          removedSeats,
                          cell.key
                      )
                    : blockSeatCell(
                          blockedSeats,
                          removedSeats,
                          cell.key
                      );

                recordHistory();
                updateZone(zone.id, next);
                return;
            }

            // Xóa ghế.
            if (seatTool === "remove") {
                recordHistory();
                updateZone(
                    zone.id,
                    removeSeatCell(
                        blockedSeats,
                        removedSeats,
                        cell.key
                    )
                );
            }
        },
        [seatTool, updateZone, recordHistory, onAlert]
    );

    // ===== BOOLEAN OPERATIONS =====

    /**
     * Gộp các khu vực đang chọn thành một khối.
     */
    const handleCombine = useCallback(
        (operation) => {
            const result = combineSelection(operation);

            if (!result.ok) {
                onAlert?.("error", result.reason);
                return;
            }

            onAlert?.(
                "success",
                "Đã gộp các khu vực thành một khối liền mạch."
            );
        },
        [combineSelection, onAlert]
    );

    /**
     * Tách khối đã gộp về các thành phần gốc.
     */
    const handleSplit = useCallback(() => {
        const result = splitSelection();

        if (!result.ok) {
            onAlert?.("error", result.reason);
            return;
        }

        onAlert?.(
            "success",
            "Đã tách khối thành các thành phần."
        );
    }, [splitSelection, onAlert]);

    // ===== SAVE =====

    const handleSave = () => {
        if (!name.trim()) {
            onAlert?.(
                "error",
                "Vui lòng nhập tên sơ đồ sự kiện."
            );
            return;
        }

        if (zones.length === 0) {
            onAlert?.(
                "error",
                "Sơ đồ ghế cần ít nhất một khu vực."
            );
            return;
        }

        const invalidZone = zones.find(
            (zone) => !zone.name?.trim()
        );

        if (invalidZone) {
            onAlert?.(
                "error",
                "Vui lòng nhập tên cho tất cả khu vực."
            );
            return;
        }

        const invalidSeated = zones.find(
            (zone) =>
                zone.type === "SEATED" &&
                (
                    (Number(zone.rowCount) || 0) === 0 ||
                    (Number(zone.seatPerRow) || 0) === 0
                )
        );

        if (invalidSeated) {
            onAlert?.(
                "error",
                `Khu vực "${invalidSeated.name}" cần ít nhất một hàng và một ghế.`
            );
            return;
        }

        const payload = {
            name: name.trim(),
            status,
            canvasWidth,
            canvasHeight,

            zones: zones.map((zone) => {
                const blockedSeats = Array.isArray(zone.blockedSeats)
                    ? zone.blockedSeats
                    : [];

                const removedSeats = Array.isArray(zone.removedSeats)
                    ? zone.removedSeats
                    : [];

                const rowCount = Number(zone.rowCount) || 0;
                const seatPerRow = Number(zone.seatPerRow) || 0;

                const capacity =
                    zone.type === "STANDING"
                        ? Number(zone.capacity) || 0
                        : zone.type === "SEATED"
                          ? Math.max(
                                0,
                                rowCount * seatPerRow -
                                    removedSeats.length -
                                    blockedSeats.length
                            )
                          : 0;

                return {
                    name: zone.name.trim(),
                    code: zone.code?.trim() || null,

                    color: zone.color,
                    type: zone.type,
                    shape: zone.shape,

                    price:
                        zone.type === "STAGE"
                            ? 0
                            : Number(zone.price) || 0,

                    rowCount:
                        zone.type === "SEATED" ? rowCount : 0,

                    seatPerRow:
                        zone.type === "SEATED" ? seatPerRow : 0,

                    blockedSeats:
                        zone.type === "SEATED"
                            ? blockedSeats
                            : [],

                    removedSeats:
                        zone.type === "SEATED"
                            ? removedSeats
                            : [],

                    seatNumbering:
                        zone.seatNumbering === "COLUMN"
                            ? "COLUMN"
                            : "ROW",

                    capacity,

                    posX: Number(zone.posX) || 0,
                    posY: Number(zone.posY) || 0,
                    width: Number(zone.width) || 120,
                    height: Number(zone.height) || 60,
                    rotation: Number(zone.rotation) || 0,
                    level: Number(zone.level) || 1,

                    points: zone.points || null,
                    holes: zone.holes || null,
                    originParts: zone.originParts || null,

                    groupId: zone.groupId || null,
                    zIndex: Number(zone.zIndex) || 0,

                    flipX: zone.flipX === true,
                    flipY: zone.flipY === true,

                    // Trạng thái khóa Zone.
                    isLocked: zone.isLocked === true,

                    // Cấu hình đánh số ghế Pretix.
                    numberingMode: zone.numberingMode || "SEQUENTIAL",
                    numberingConfig: zone.numberingConfig || {},

                    // Giữ nguyên danh sách ghế đã lưu (bao gồm VIP / WHEELCHAIR
                    // và trạng thái RESERVED / BOOKED) khi có.
                    ...(Array.isArray(zone.seats) && zone.seats.length > 0
                        ? {
                              seats: zone.seats.map((seat) => ({
                                  rowLabel: String(seat.rowLabel ?? ""),
                                  seatNumber: String(seat.seatNumber ?? ""),
                                  type:
                                      zone.seatTypes?.[
                                          `${seat.rowLabel}|${seat.seatNumber}`
                                      ] || seat.type || "STANDARD",
                                  status: seat.status || "AVAILABLE",
                                  posX: Number(seat.posX) || 0,
                                  posY: Number(seat.posY) || 0,
                              })),
                          }
                        : {}),
                };
            }),
        };

        onSave?.(payload);
    };

    if (!open) return null;

    return (
        <div className="flex h-full min-h-0 w-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            {previewOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6"
                    onClick={() => setPreviewOpen(false)}
                >
                    <div
                        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-5 py-3">
                            <div>
                                <h3 className="text-sm font-semibold text-gray-900">
                                    Xem trước: {name || "Sơ đồ ghế"}
                                </h3>
                                <p className="text-xs text-gray-400">
                                    {zones.length} khu vực · {totalSeats} ghế
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPreviewOpen(false)}
                                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
                                title="Đóng xem trước"
                            >
                                <X size={16} />
                            </button>
                        </div>
                        <div className="min-h-0 flex-1 overflow-auto p-5">
                            <SeatMapPreview
                                seatMap={{
                                    name,
                                    status,
                                    canvasWidth,
                                    canvasHeight,
                                    zones,
                                }}
                                bordered
                            />
                        </div>
                    </div>
                </div>
            )}
            {/* ===== MAIN CONTENT ===== */}
            <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[280px_minmax(0,1fr)_300px]">
                {/* ===== LEFT SIDEBAR ===== */}
                <aside className="min-h-0 overflow-y-auto border-b border-gray-100 lg:border-b-0 lg:border-r">
                    <SeatMapSidebar
                        name={name}
                        onNameChange={setName}
                        canvasWidth={canvasWidth}
                        canvasHeight={canvasHeight}
                        onCanvasWidthChange={setCanvasWidth}
                        onCanvasHeightChange={setCanvasHeight}
                        totalSeats={totalSeats}
                        zones={zones}
                        onAddZone={addZone}
                        onSelectZone={selectZone}
                        selectedZoneIds={selectedZoneIds}
                        onReorder={reorderSelection}
                        onDeleteZone={removeZone}
                    />
                </aside>

                {/* ===== CENTER CANVAS ===== */}
                <section className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-gray-50">
                    {/* ===== MAIN TOOLBAR ===== */}
                    <div className="flex shrink-0 flex-nowrap items-center gap-1.5 overflow-x-auto border-b border-gray-200 bg-white px-2 py-1">
                        {/* Undo / Redo */}
                        <div className="flex items-center rounded-lg border border-gray-200">
                            <button
                                type="button"
                                onClick={undo}
                                disabled={!canUndo}
                                title="Hoàn tác (Ctrl+Z)"
                                className="rounded-l-lg p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-40"
                            >
                                <Undo2 size={15} />
                            </button>
                            <button
                                type="button"
                                onClick={redo}
                                disabled={!canRedo}
                                title="Làm lại (Ctrl+Y)"
                                className="rounded-r-lg border-l border-gray-200 p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-40"
                            >
                                <Redo2 size={15} />
                            </button>
                        </div>

                        {/* Pointer / Pan */}
                        <div className="flex items-center rounded-lg border border-gray-200">
                            <button
                                type="button"
                                onClick={() => {
                                    setSeatTool("none");
                                    setPanMode(false);
                                }}
                                title="Chọn / Con trỏ (thoát chế độ Khóa, Xóa ghế)"
                                className={`rounded-l-lg p-2 transition ${
                                    seatTool === "none" && !panMode
                                        ? "bg-blue-50 text-blue-700"
                                        : "text-gray-500 hover:bg-gray-100"
                                }`}
                            >
                                <MousePointer2 size={15} />
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                        setSeatTool("none");
                        viewportRef.current?.togglePanMode();
                    }}
                                title="Bàn tay: kéo di chuyển canvas (hoặc giữ Space)"
                                className={`rounded-r-lg border-l border-gray-200 p-2 transition ${
                                    seatTool === "none" && panMode
                                        ? "bg-blue-50 text-blue-700"
                                        : "text-gray-500 hover:bg-gray-100"
                                }`}
                            >
                                <Hand size={15} />
                            </button>
                        </div>

                        {/* Zoom presets */}
                        <div className="flex items-center rounded-lg border border-gray-200">
                            <button
                                type="button"
                                onClick={() => viewportRef.current?.zoomIn()}
                                title="Phóng to (Ctrl+=)"
                                className="rounded-l-lg p-1.5 text-gray-500 hover:bg-gray-100"
                            >
                                <ZoomIn size={15} />
                            </button>
                            <button
                                type="button"
                                onClick={() => viewportRef.current?.zoomOut()}
                                title="Thu nhỏ (Ctrl+-)"
                                className="border-l border-gray-200 p-2 text-gray-500 hover:bg-gray-100"
                            >
                                <ZoomOut size={15} />
                            </button>
                            <button
                                type="button"
                                onClick={() => viewportRef.current?.fitToScreen()}
                                title="Vừa khít màn hình (Ctrl+0)"
                                className="border-l border-gray-200 p-2 text-gray-500 hover:bg-gray-100"
                            >
                                <Maximize2 size={15} />
                            </button>
                            <button
                                type="button"
                                disabled={selectedZones.length === 0}
                                onClick={() =>
                                    viewportRef.current?.fitBounds(
                                        editor.selectionBounds
                                    )
                                }
                                title="Zoom theo vùng đang chọn"
                                className="rounded-r-lg border-l border-gray-200 p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-40"
                            >
                                <Focus size={15} />
                            </button>
                        </div>

                        {/* Copy / Cut / Paste / Duplicate */}
                        <div className="flex items-center rounded-lg border border-gray-200">
                            <button
                                type="button"
                                onClick={copyZone}
                                disabled={selectedZoneIds.length === 0}
                                title="Copy khu vực (Ctrl+C)"
                                className="rounded-l-lg p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-40"
                            >
                                <Copy size={15} />
                            </button>
                            <button
                                type="button"
                                onClick={cutSelection}
                                disabled={selectedZoneIds.length === 0}
                                title="Cắt khu vực (Ctrl+X)"
                                className="border-l border-gray-200 p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-40"
                            >
                                <Scissors size={15} />
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    pasteWholeMap() || pasteZone()
                                }
                                title="Dán khu vực / sơ đồ (Ctrl+V)"
                                className="border-l border-gray-200 p-2 text-gray-500 hover:bg-gray-100"
                            >
                                <ClipboardPaste size={15} />
                            </button>
                            <button
                                type="button"
                                onClick={duplicateZone}
                                disabled={selectedZoneIds.length === 0}
                                title="Nhân bản khu vực (Ctrl+D)"
                                className="rounded-r-lg border-l border-gray-200 p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-40"
                            >
                                <CopyPlus size={15} />
                            </button>
                        </div>

                        {/* Lock / Delete */}
                        <div className="flex items-center rounded-lg border border-gray-200">
                            <button
                                type="button"
                                onClick={toggleZoneLock}
                                disabled={selectedZones.length === 0}
                                title={
                                    selectedZones.some(
                                        (zone) => !zone.isLocked
                                    )
                                        ? "Khóa khu vực đang chọn"
                                        : "Mở khóa khu vực đang chọn"
                                }
                                className="rounded-l-lg p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-40"
                            >
                                {selectedZones.length > 0 &&
                                selectedZones.every((zone) => zone.isLocked) ? (
                                    <LockOpen size={15} />
                                ) : (
                                    <Lock size={15} />
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={removeSelectedZones}
                                disabled={selectedZoneIds.length === 0}
                                title="Xóa khu vực đang chọn (Delete)"
                                className="rounded-r-lg border-l border-gray-200 p-1.5 text-red-500 hover:bg-red-50 disabled:opacity-40"
                            >
                                <Trash size={15} />
                            </button>
                        </div>

                        {/* Selection */}
                        <div className="flex items-center rounded-lg border border-gray-200">
                            <button
                                type="button"
                                onClick={selectAllZones}
                                title="Chọn tất cả khu vực (Ctrl+Shift+A)"
                                className="rounded-l-lg px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100"
                            >
                                Chọn tất cả
                            </button>
                            <button
                                type="button"
                                onClick={clearSelection}
                                disabled={selectedZoneIds.length === 0}
                                title="Bỏ chọn (Esc)"
                                className="rounded-r-lg border-l border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-40"
                            >
                                Bỏ chọn
                            </button>
                        </div>

                        {/* Copy / Paste whole map */}
                        <div className="flex items-center rounded-lg border border-gray-200">
                            <button
                                type="button"
                                onClick={copyWholeMap}
                                title="Copy toàn bộ sơ đồ để dán sang sơ đồ khác"
                                className="rounded-l-lg px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100"
                            >
                                Copy sơ đồ
                            </button>
                            <button
                                type="button"
                                onClick={pasteWholeMap}
                                title="Dán toàn bộ sơ đồ đã copy"
                                className="rounded-r-lg border-l border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100"
                            >
                                Dán sơ đồ
                            </button>
                        </div>

                        {/* Grid hiển thị & Snap-to-Grid độc lập */}
                        <div className="flex items-center rounded-lg border border-gray-200">
                            <button
                                type="button"
                                onClick={() => setShowGrid((prev) => !prev)}
                                className={`rounded-l-lg flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition ${
                                    showGrid
                                        ? "bg-blue-50 text-blue-700"
                                        : "text-gray-500 hover:bg-gray-50"
                                }`}
                                title="Ẩn / hiện đường lưới"
                            >
                                <Ruler size={14} />
                                Lưới {GRID_SIZE}px
                            </button>
                            <button
                                type="button"
                                onClick={() => setSnapToGrid((prev) => !prev)}
                                className={`rounded-r-lg border-l border-gray-200 flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition ${
                                    snapToGrid
                                        ? "bg-blue-50 text-blue-700"
                                        : "text-gray-500 hover:bg-gray-50"
                                }`}
                                title="Bật / tắt dính vào lưới khi kéo"
                            >
                                <Magnet size={14} />
                                Snap
                            </button>
                        </div>

                        {/* Preview & Trạng thái */}
                        <div className="flex items-center rounded-lg border border-gray-200">
                            <button
                                type="button"
                                onClick={() => setPreviewOpen(true)}
                                title="Xem trước sơ đồ"
                                className="flex items-center gap-1.5 rounded-l-lg px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100"
                            >
                                <Eye size={14} />
                                Preview
                            </button>
                            <select
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                                title="Trạng thái sơ đồ"
                                className="rounded-r-lg border-l border-gray-200 bg-white px-2 py-2 text-xs font-medium text-gray-600 outline-none"
                            >
                                <option value="DRAFT">Bản nháp</option>
                                <option value="READY">Sẵn sàng</option>
                                <option value="ARCHIVED">Lưu trữ</option>
                            </select>
                        </div>

                        {/* Seat tools */}
                        <div className="flex items-center rounded-lg border border-gray-200">
                            <button
                                type="button"
                                onClick={() =>
                                    setSeatTool((prev) =>
                                        prev === "block" ? "none" : "block"
                                    )
                                }
                                title="Khóa ghế: bấm vào ô ghế để không bán vé"
                                className={`flex items-center gap-1.5 rounded-l-lg px-3 py-2 text-xs font-medium transition ${
                                    seatTool === "block"
                                        ? "bg-amber-100 text-amber-700"
                                        : "text-gray-500 hover:bg-gray-50"
                                }`}
                            >
                                <Lock size={14} />
                                Khóa ghế
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    setSeatTool((prev) =>
                                        prev === "remove" ? "none" : "remove"
                                    )
                                }
                                title="Xóa ghế: bấm vào ô để tạo hàng so le"
                                className={`flex items-center gap-1.5 rounded-r-lg border-l border-gray-200 px-3 py-2 text-xs font-medium transition ${
                                    seatTool === "remove"
                                        ? "bg-red-100 text-red-700"
                                        : "text-gray-500 hover:bg-gray-50"
                                }`}
                            >
                                <Trash size={14} />
                                Xóa ghế
                            </button>
                        </div>

                        {/* Canvas dimensions */}
                        <p className="ml-auto flex shrink-0 items-center gap-1.5 text-xs text-gray-400">
                            <Ruler size={14} />
                            {canvasWidth} × {canvasHeight}
                        </p>
                    </div>

                    {/* ===== ARRANGE TOOLBAR ===== */}
                    <div className="shrink-0 overflow-x-auto border-b border-gray-200 bg-white px-2 py-0.5">
                        <CanvasArrangeToolbar
                            selectedCount={selectedZoneIds.length}
                            hasGroup={selectedZones.some((zone) => zone.groupId)}
                            canSplit={selectedZones.some(
                                (zone) =>
                                    (Array.isArray(zone.originParts) &&
                                        zone.originParts.length > 0) ||
                                    (Array.isArray(zone.holes) &&
                                        zone.holes.length > 0)
                            )}
                            onGroup={groupSelection}
                            onUngroup={ungroupSelection}
                            onCombine={handleCombine}
                            onSplit={handleSplit}
                            onAlign={alignSelection}
                            onDistribute={distributeSelection}
                            onReorder={reorderSelection}
                            onFlip={flipSelection}
                            onRotate={rotateSelection}
                            onAlert={onAlert}
                        />
                    </div>

                    {/* ===== CANVAS ===== */}
                    <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
                        <SeatMapCanvas
                            zones={zones}
                            selectedZoneIds={selectedZoneIds}
                            onSelectZone={selectZone}
                            onSelectZonesInRect={selectZonesInRect}
                            onUpdateZone={updateZone}
                            onUpdateZones={updateZones}
                            onBeforeDrag={pushHistory}
                            canvasWidth={canvasWidth}
                            canvasHeight={canvasHeight}
                            showGrid={showGrid}
                            snapToGridEnabled={snapToGrid}
                            panMode={panMode}
                            onViewportReady={handleViewportReady}
                            seatTool={seatTool}
                            onSeatCellClick={handleSeatCellClick}
                        />
                    </div>
                </section>

                {/* ===== RIGHT PROPERTIES PANEL ===== */}
                <aside className="min-h-0 overflow-y-auto border-t border-gray-100 lg:border-l lg:border-t-0">
                    {selectedZone ? (
                        <ZonePropertiesPanel
                            zone={selectedZone}
                            selectedCount={selectedZoneIds.length}
                            onChange={handlePropertyChange}
                            onClose={() => selectZone(null)}
                            onDelete={removeZone}
                            onDeleteSelected={removeSelectedZones}
                            onDuplicate={handleDuplicateById}
                            seatTool={seatTool}
                            onSeatToolChange={setSeatTool}
                        />
                    ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
                            <p className="text-sm font-medium text-gray-500">
                                Chưa chọn khu vực nào
                            </p>
                            <p className="text-xs text-gray-400">
                                Bấm vào một khối trên canvas để xem và chỉnh thuộc tính.
                            </p>
                        </div>
                    )}
                </aside>
            </div>

            {/* ===== FOOTER ===== */}
            <footer className="fixed inset-x-0 bottom-0 z-30 flex shrink-0 items-center justify-end gap-3 border-t border-gray-200 bg-white px-4 py-2 shadow-[0_-2px_8px_rgba(0,0,0,0.06)]">
                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={handleRequestClose}
                        disabled={saving}
                    >
                        Hủy
                    </Button>
                    <Button
                        type="button"
                        variant="primary"
                        onClick={handleSave}
                        disabled={saving}
                    >
                        <Save size={16} />
                        {saving
                            ? "Đang lưu..."
                            : seatMap
                              ? "Lưu thay đổi"
                              : "Tạo sơ đồ"}
                    </Button>
                </div>
            </footer>
        </div>
    );
}

export default SeatMapEditor;