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

    // Ghế trong editor dùng ô tròn giống trang đặt vé.
    // Khoảng hở nhỏ giúp từng ghế tách biệt trực quan hơn.
    const inset = Math.max(1, Math.min(3, size * 0.12));
    const radius = Math.max(1, (size - inset * 2) / 2);

    const fill = isRemoved
        ? "rgba(255,255,255,0.08)"
        : isBlocked
          ? "rgba(15,23,42,0.65)"
          : "rgba(255,255,255,0.95)";

    const stroke = isRemoved
        ? "rgba(248,113,113,0.85)"
        : isBlocked
          ? "rgba(255,255,255,0.4)"
          : "rgba(255,255,255,0.8)";

    const numberColor = isBlocked ? "rgba(255,255,255,0.55)" : "#0f172a";
    const showLabel = size >= 16 && !isRemoved;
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
                dash={isRemoved ? [3, 2] : undefined}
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
