import { useCallback, useEffect, useMemo, useRef } from "react";
import { Layer, Stage } from "react-konva";

import { getSelectionBounds } from "../../../../../utils/canvas/canvasGeometry";

import BackgroundLayer from "../layers/BackgroundLayer";
import GridLayer from "../layers/GridLayer";
import MarqueeLayer from "../layers/MarqueeLayer";
import SelectionLayer from "../layers/SelectionLayer";
import GroupTransformerLayer from "../layers/GroupTransformerLayer";
import ZoneLayer from "../layers/ZoneLayer";

import useCanvasTransform from "../hooks/useCanvasTransform";
import useStageViewport from "../hooks/useStageViewport";
import useMarqueeSelection from "../hooks/useMarqueeSelection";

/**
 * ============================================================
 * CANVAS SƠ ĐỒ GHẾ (REACT KONVA)
 * ============================================================
 *
 * Vùng canvas nằm trong khung cuộn native (overflow: auto) nên có
 * thanh cuộn chuẩn của trình duyệt, đồng bộ với zoom / kéo chuột.
 */
export default function SeatMapCanvas({
    zones = [],
    selectedZoneIds = [],
    onSelectZone,
    onSelectZonesInRect,
    onUpdateZone,
    onUpdateZones,
    onBeforeDrag,
    canvasWidth = 900,
    canvasHeight = 600,
    showGrid = true,
    seatTool = "none",
    onSeatCellClick,
    gridSize = 20,
    snapToGridEnabled = true,
    panMode = false,
    onViewportReady,
}) {
    const containerRef = useRef(null);
    const stageRef = useRef(null);
    const panModeRef = useRef(panMode);

    const {
        viewport,
        scale,
        position,
        handleWheel,
        zoomIn,
        zoomOut,
        resetView,
        fitBounds,
        fitToScreen,
        togglePanMode,
        startPan,
        spacePressedRef,
    } = useStageViewport({
        stageRef,
        containerRef,
        canvasWidth,
        canvasHeight,
    });

    useEffect(() => {
        if (panMode !== panModeRef.current) {
            panModeRef.current = panMode;
        }
    }, [panMode]);

    useEffect(() => {
        onViewportReady?.({
            zoomIn,
            zoomOut,
            resetView,
            fitBounds,
            fitToScreen,
            panMode,
            togglePanMode,
        });
    }, [
        onViewportReady,
        zoomIn,
        zoomOut,
        resetView,
        fitBounds,
        fitToScreen,
        panMode,
        togglePanMode,
    ]);

    const { marquee, startMarquee } = useMarqueeSelection({
        stageRef,
        onSelectZone,
        onSelectZonesInRect,
        spacePressedRef,
    });

    const {
        startMove,
        startResize,
        startRotate,
        startPointDrag,
    } = useCanvasTransform({
        stageRef,
        zones,
        selectedZoneIds,
        onSelectZone,
        onUpdateZone,
        onUpdateZones,
        onBeforeDrag,
        canvasWidth,
        canvasHeight,
        gridSize,
        snapToGridEnabled,
    });

    // Sắp xếp theo z-order để vẽ đúng thứ tự.
    const orderedZones = useMemo(
        () =>
            [...zones].sort(
                (a, b) => (a.zIndex || 0) - (b.zIndex || 0)
            ),
        [zones]
    );

    /**
     * Nhóm đang chọn: tất cả zone được chọn phải thuộc CÙNG một
     * groupId (và không bị khoá) thì mới coi là một nhóm.
     */
    const groupId = useMemo(() => {
        if (selectedZoneIds.length === 0) return null;

        const selected = zones.filter(
            (item) =>
                selectedZoneIds.includes(item.id) && !item.isLocked
        );

        if (selected.length === 0) return null;

        const ids = new Set(selected.map((item) => item.groupId || null));

        if (ids.size !== 1) return null;

        const only = ids.values().next().value;

        return only || null;
    }, [zones, selectedZoneIds]);

    // Các thành viên của nhóm đang chọn.
    const groupMembers = useMemo(() => {
        if (!groupId) return [];

        return zones.filter(
            (item) => item.groupId === groupId && !item.isLocked
        );
    }, [zones, groupId]);

    // Hộp bao trọn của nhóm.
    const groupBounds = useMemo(() => {
        if (groupMembers.length < 2) return null;

        return getSelectionBounds(groupMembers);
    }, [groupMembers]);

    // Hộp bao của vùng chọn (nhiều zone, chưa gom nhóm).
    const selectionBounds = useMemo(() => {
        const selected = zones.filter((zone) =>
            selectedZoneIds.includes(zone.id)
        );

        if (selected.length < 2) return null;

        return getSelectionBounds(selected);
    }, [zones, selectedZoneIds]);

    const handleZonePointerDown = useCallback(
        (event, zone) => {
            startMove(event, zone);
        },
        [startMove]
    );

    const handleGroupResizeStart = useCallback(
        (event, handle) => {
            const anchor = groupMembers[0];

            if (!anchor) return;

            startResize(event, anchor, handle);
        },
        [groupMembers, startResize]
    );

    const handleGroupRotateStart = useCallback(
        (event) => {
            const anchor = groupMembers[0];

            if (!anchor) return;

            startRotate(event, anchor);
        },
        [groupMembers, startRotate]
    );

    // Kích thước nội dung sau zoom để trình duyệt tạo thanh cuộn native.
    // Phần đệm âm (khi position âm) cần được tính vào scrollArea để
    // thanh cuộn có thể kéo lên/trái trở lại vùng âm sau khi zoom/pan.
    const minLeft = Math.min(0, position.x);
    const minTop = Math.min(0, position.y);
    const maxRight = Math.max(viewport.width, position.x + canvasWidth * scale);
    const maxBottom = Math.max(
        viewport.height,
        position.y + canvasHeight * scale
    );
    const contentLeft = minLeft;
    const contentTop = minTop;
    const contentWidth = Math.ceil(maxRight - minLeft);
    const contentHeight = Math.ceil(maxBottom - minTop);

    return (
        <div
            ref={containerRef}
            className="relative h-full w-full overflow-auto bg-gray-50"
            style={{ minHeight: 400 }}
        >
            <div
                className="relative"
                style={{
                    width: contentWidth,
                    height: contentHeight,
                    marginLeft: contentLeft,
                    marginTop: contentTop,
                }}
            >
                <div
                    className="absolute top-0 left-0"
                    style={{
                        width: contentWidth,
                        height: contentHeight,
                        transform: `translate(${-contentLeft}px, ${-contentTop}px)`,
                    }}
                >
                    <Stage
                        ref={stageRef}
                        width={contentWidth}
                        height={contentHeight}
                    scaleX={scale}
                    scaleY={scale}
                    x={position.x}
                    y={position.y}
                    onWheel={handleWheel}
                    onContextMenu={(event) => {
                        event.evt.preventDefault();
                    }}
                    onPointerDown={(event) => {
                        if (event.target !== stageRef.current) return;

                        startMarquee(event);
                    }}
                    onMouseDown={(event) => {
                        if (event.target !== stageRef.current) return;

                        startPan(event);
                    }}
                >
                    <BackgroundLayer
                        width={canvasWidth}
                        height={canvasHeight}
                    />

                    <GridLayer
                        width={canvasWidth}
                        height={canvasHeight}
                        gridSize={gridSize}
                        visible={showGrid}
                    />

                    {/* Các khu vực */}
                    <Layer>
                        {orderedZones.map((zone) => (
                            <ZoneLayer
                                key={zone.id}
                                zone={zone}
                                isSelected={selectedZoneIds.includes(zone.id)}
                                hideHandles={
                                    Boolean(zone.isLocked) || Boolean(groupId)
                                }
                                seatTool={seatTool}
                                onPointerDown={(event) =>
                                    handleZonePointerDown(event, zone)
                                }
                                onResizeStart={(event, handle) =>
                                    startResize(event, zone, handle)
                                }
                                onRotateStart={(event) =>
                                    startRotate(event, zone)
                                }
                                onPointChange={(event, index) =>
                                    startPointDrag(event, zone, index)
                                }
                                onSeatCellClick={(cell) =>
                                    onSeatCellClick?.(zone, cell)
                                }
                            />
                        ))}
                    </Layer>

                    <SelectionLayer
                        groupBounds={groupBounds}
                        groupCount={groupMembers.length}
                        selectionBounds={selectionBounds}
                        selectionCount={selectedZoneIds.length}
                        showSelection={selectedZoneIds.length > 1}
                    />

                    <GroupTransformerLayer
                        bounds={groupBounds}
                        onResizeStart={handleGroupResizeStart}
                        onRotateStart={handleGroupRotateStart}
                    />

                    <MarqueeLayer rect={marquee} />
                </Stage>
                </div>
            </div>

            {/* Thanh điều khiển zoom (cố định góc phải dưới, không làm tăng nội dung cuộn) */}
            <div className="pointer-events-none absolute bottom-4 right-5 z-10">
                <div className="pointer-events-auto flex items-center gap-1 rounded-lg border border-gray-200 bg-white p-1 shadow-md">
                    <button
                        type="button"
                        onClick={zoomOut}
                        title="Thu nhỏ"
                        className="rounded px-2 py-1 text-sm text-gray-600 transition hover:bg-gray-100"
                    >
                        −
                    </button>

                    <span className="min-w-[52px] text-center text-xs font-medium text-gray-600">
                        {Math.round(scale * 100)}%
                    </span>

                    <button
                        type="button"
                        onClick={zoomIn}
                        title="Phóng to"
                        className="rounded px-2 py-1 text-sm text-gray-600 transition hover:bg-gray-100"
                    >
                        +
                    </button>

                    <button
                        type="button"
                        onClick={resetView}
                        title="Vừa khít màn hình (Ctrl+0)"
                        className="rounded px-2 py-1 text-xs text-gray-600 transition hover:bg-gray-100"
                    >
                        Fit
                    </button>
                </div>
            </div>
        </div>
    );
}
