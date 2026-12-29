import { memo, useMemo } from "react";
import { Group } from "react-konva";

import { buildSeatLayout } from "../../../../../utils/seats/seatLayout";
import {
    buildRemovedSeatHoles,
    mergeZoneHoles,
} from "../../../../../utils/seats/removedSeatHoles";
import { ZONE_TYPE_LABEL } from "../../../../../constants/seatmapConstants";

import ZoneShape from "../shapes/ZoneShape";
import SeatShape from "../shapes/SeatShape";
import TextShape from "../shapes/TextShape";
import StageShape from "../shapes/StageShape";
import TransformerHandles from "../shapes/TransformerHandles";
import PolygonPointsLayer from "../shapes/PolygonPointsLayer";

/**
 * Một khu vực (zone) trên canvas Konva.
 *
 * Cấu trúc:
 *   Group (đặt tâm tại giữa khối + xoay)
 *     └ Group (offset = -w/2, -h/2 -> toạ độ 0..w, 0..h)
 *         ├ Group (clip theo lưới ghế còn lại) -> ZoneShape / StageShape
 *         ├ ZoneShape trong suốt (bắt sự kiện chọn / kéo toàn khối)
 *         ├ Group (các ô ghế)
 *         ├ TextShape (tên + số chỗ)
 *         ├ PolygonPointsLayer (tay nắm đỉnh đa giác)
 *         └ TransformerHandles (tay nắm dãn / xoay)
 */
function ZoneLayer({
    zone,
    isSelected = false,
    hideHandles = false,
    seatTool = "none",
    isDragging = false,
    onPointerDown,
    onResizeStart,
    onRotateStart,
    onPointChange,
    onSeatCellClick,
}) {
    const width = Math.max(Number(zone?.width) || 0, 1);
    const height = Math.max(Number(zone?.height) || 0, 1);

    const rotation = Number(zone?.rotation) || 0;

    const isStage = zone?.type === "STAGE";

    const posX = Number(zone?.posX) || 0;
    const posY = Number(zone?.posY) || 0;

    // Sức chứa hiển thị trên nhãn.
    const capacity = useMemo(() => {
        if (zone?.type === "SEATED") {
            return (
                (Number(zone.rowCount) || 0) *
                (Number(zone.seatPerRow) || 0)
            );
        }

        if (zone?.type === "STANDING") {
            return Number(zone.capacity) || 0;
        }

        return null;
    }, [zone?.type, zone?.rowCount, zone?.seatPerRow, zone?.capacity]);

    // Lưới ghế (chỉ với zone SEATED).
    const seatLayout = useMemo(() => {
        if (zone?.type !== "SEATED") return null;

        const rowCount = Math.max(0, Number(zone.rowCount) || 0);
        const seatPerRow = Math.max(0, Number(zone.seatPerRow) || 0);

        if (rowCount === 0 || seatPerRow === 0) return null;

        return buildSeatLayout({
            rowCount,
            seatPerRow,
            width,
            height,
            removedSeats: zone.removedSeats,
            blockedSeats: zone.blockedSeats,
            seatTypes: zone.seatTypes,
            numberingMode: zone.numberingMode,
            numberingConfig: zone.numberingConfig,
        });
    }, [
        zone,
        width,
        height,
    ]);

    const seatCells = seatLayout?.cells || [];
    const removedSeatCells = seatLayout?.removedCells || [];

    // Vết khuyết theo từng ô ghế đã xoá (cả canvas & preview dùng chung).
    const removedSeatHoles = useMemo(
        () =>
            isStage || zone?.type !== "SEATED"
                ? []
                : buildRemovedSeatHoles({
                      rowCount: zone?.rowCount,
                      seatPerRow: zone?.seatPerRow,
                      width,
                      height,
                      removedSeats: zone?.removedSeats,
                      gap: 0,
                  }),
        [
            isStage,
            zone?.type,
            zone?.rowCount,
            zone?.seatPerRow,
            zone?.removedSeats,
            width,
            height,
        ]
    );

    // Gộp lỗ thiết kế (zone.holes) với lỗ do xoá ghế.
    const effectiveHoles = useMemo(
        () => mergeZoneHoles(zone?.holes, removedSeatHoles),
        [zone?.holes, removedSeatHoles]
    );

    // Vùng đặt nhãn: căn giữa phần ghế còn lại.
    const labelBounds = useMemo(() => {
        if (seatLayout?.contentBounds) return seatLayout.contentBounds;

        return { x: 0, y: 0, width, height };
    }, [seatLayout?.contentBounds, width, height]);

    // Lật gương: dùng scale âm theo trục.
    const flipX = zone?.flipX === true;
    const flipY = zone?.flipY === true;

    const showPoints =
        isSelected &&
        zone?.shape === "POLYGON" &&
        Array.isArray(zone?.points) &&
        zone.points.length >= 3;

    const stroke = isSelected
        ? "#1D4ED8"
        : "rgba(255,255,255,0.85)";

    const strokeWidth = isSelected ? 3 : 2;

    const handlePointerDown = (event) => {
        onPointerDown?.(event);
    };

    return (
        <Group
            id={`zone-${zone.id}`}
            name={`zone:${zone.id}`}
            x={posX + width / 2}
            y={posY + height / 2}
            rotation={rotation}
            opacity={isDragging ? 0.8 : 1}
        >
            <Group offsetX={width / 2} offsetY={height / 2}>
                {/* Thân hình khu vực (có lỗ cắt theo từng ô đã xoá) */}
                {isStage ? (
                    <StageShape
                        shape={zone.shape}
                        width={width}
                        height={height}
                        points={zone.points}
                        holes={effectiveHoles}
                        color={zone.color || "#334155"}
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                        listening={false}
                    />
                ) : (
                    <ZoneShape
                        shape={zone.shape}
                        width={width}
                        height={height}
                        points={zone.points}
                        holes={effectiveHoles}
                        color={zone.color || "#3b82f6"}
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                        listening={false}
                    />
                )}

                {/* Lớp trong suốt bắt sự kiện chọn / kéo cho toàn khối.
                    Đặt SAU lớp ghế để ô ghế vẫn bấm được. */}
                <ZoneShape
                    shape={zone.shape || "RECTANGLE"}
                    width={width}
                    height={height}
                    points={zone.points}
                    holes={effectiveHoles}
                    color="rgba(0,0,0,0)"
                    stroke="rgba(0,0,0,0)"
                    strokeWidth={0}
                    onPointerDown={handlePointerDown}
                />

                {/* Các ô ghế */}
                {(seatCells.length > 0 || removedSeatCells.length > 0) && (
                    <Group listening={seatTool !== "none"}>
                        {seatCells.map((cell) => (
                            <SeatShape
                                key={cell.key}
                                cell={cell}
                                x={cell.x}
                                y={cell.y}
                                size={cell.size}
                                seatTool={seatTool}
                                onSeatCellClick={(clicked) =>
                                    onSeatCellClick?.(clicked)
                                }
                            />
                        ))}

                        {removedSeatCells.map((cell) => (
                            <SeatShape
                                key={cell.key}
                                cell={cell}
                                x={cell.x}
                                y={cell.y}
                                size={cell.size}
                                seatTool={seatTool}
                                onSeatCellClick={(clicked) =>
                                    onSeatCellClick?.(clicked)
                                }
                            />
                        ))}
                    </Group>
                )}

                {/* Tên + số chỗ.
                    Nằm trong cùng hệ toạ độ offset với khối hình; khi lật gương
                    thì đảo toạ độ nhãn để chữ vẫn đọc được bình thường. */}
                <TextShape
                    name={zone.name || ""}
                    code={zone.code || ""}
                    capacity={capacity}
                    capacityLabel={
                        capacity === null
                            ? ""
                            : isStage
                              ? ZONE_TYPE_LABEL.STAGE
                              : `${capacity} chỗ`
                    }
                    x={flipX ? width - (labelBounds.x + labelBounds.width) : labelBounds.x}
                    y={flipY ? height - (labelBounds.y + labelBounds.height) : labelBounds.y}
                    width={labelBounds.width}
                    height={labelBounds.height}
                    listening={false}
                />

                {/* Tay nắm đỉnh đa giác */}
                {showPoints && (
                    <PolygonPointsLayer
                        points={zone.points}
                        onPointChange={(event, index) => {
                            onPointChange?.(event, index);
                        }}
                    />
                )}

                {/* Tay nắm dãn / xoay */}
                {isSelected && !hideHandles && (
                    <TransformerHandles
                        width={width}
                        height={height}
                        rotation={rotation}
                        onResizeStart={(event, handle) =>
                            onResizeStart?.(event, handle)
                        }
                        onRotateStart={(event) =>
                            onRotateStart?.(event)
                        }
                    />
                )}
            </Group>
        </Group>
    );
}

export default memo(ZoneLayer);
