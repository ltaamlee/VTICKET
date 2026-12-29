import { memo } from "react";
import { Circle, Group, Text } from "react-konva";

function SeatShape({
    cell,
    x,
    y,
    size,
    seatTool = "none",
    onSeatCellClick,
}) {
    const isRemoved = Boolean(cell?.removed);
    const isBlocked = Boolean(cell?.blocked);
    const seatType = cell?.seatType || "STANDARD";

    // Ô đã xoá: không vẽ bóng / vòng tròn đứt nét lên canvas,
    // chỉ để lại vết khuyết thật từ lỗ cắt của hình zone.
    if (isRemoved) return null;

    // Ghế trong editor dùng ô tròn giống trang đặt vé.
    // Khoảng hở nhỏ giúp từng ghế tách biệt trực quan hơn.
    const inset = Math.max(1, Math.min(3, size * 0.12));
    const radius = Math.max(1, (size - inset * 2) / 2);

    const fill = isBlocked
        ? "rgba(15,23,42,0.65)"
        : seatType === "VIP"
          ? "rgba(233,213,255,0.95)"
          : seatType === "WHEELCHAIR"
            ? "rgba(165,243,252,0.95)"
            : "rgba(255,255,255,0.95)";

    const stroke = isBlocked
        ? "rgba(255,255,255,0.4)"
        : seatType === "VIP"
          ? "rgba(168,85,247,0.9)"
          : seatType === "WHEELCHAIR"
            ? "rgba(8,145,178,0.9)"
            : "rgba(255,255,255,0.8)";

    const numberColor = isBlocked ? "rgba(255,255,255,0.55)" : "#0f172a";
    const showLabel = size >= 16;
    const fontSize = Math.max(6, Math.min(10, Math.floor(radius * 0.75)));

    return (
        <Group
            x={x}
            y={y}
            listening={seatTool !== "none"}
            onClick={(e) => {
                e.cancelBubble = true;
                onSeatCellClick?.(cell);
            }}
            onTap={(e) => {
                e.cancelBubble = true;
                onSeatCellClick?.(cell);
            }}
        >
            <Circle
                x={radius + inset}
                y={radius + inset}
                radius={radius}
                fill={fill}
                stroke={stroke}
                strokeWidth={1}
            />

            {/* Hiển thị số ghế */}
            {showLabel && (
                <Text
                    x={inset}
                    y={inset}
                    width={radius * 2}
                    height={radius * 2}
                    text={cell?.seatNumber || ""}
                    fontSize={fontSize}
                    fontStyle="bold"
                    fill={numberColor}
                    align="center"
                    verticalAlign="middle"
                    listening={false}
                />
            )}
        </Group>
    );
}

export default memo(SeatShape);
