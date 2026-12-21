import { memo } from "react";
import { Group, Rect, Text } from "react-konva";

function TextShape({
    name = "",
    code = "",
    capacity = null,
    capacityLabel = "",
    x = 0,
    y = 0,
    width = 120,
    height = 60,
    nameFontSize = 11,
    codeFontSize = 8,
    capacityFontSize = 9,
    listening = false,
}) {
    const normalizedCode = String(code || "").trim();
    const showCode = normalizedCode.length > 0;
    const showCapacity = capacity !== null;

    return (
        <Group x={x} y={y} listening={listening}>
            <Text
                x={0}
                y={0}
                width={width}
                height={height}
                text={name}
                align="center"
                verticalAlign="middle"
                fontSize={nameFontSize}
                fontStyle="bold"
                fill="#FFFFFF"
                wrap="none"
                ellipsis
                listening={false}
                shadowColor="#000000"
                shadowBlur={2}
                shadowOpacity={0.5}
                shadowOffsetY={1}
            />

            {!showCapacity && showCode ? (
                <Text
                    x={0}
                    y={height / 2 + 8}
                    width={width}
                    height={codeFontSize + 6}
                    text={normalizedCode}
                    align="center"
                    verticalAlign="middle"
                    fontSize={codeFontSize}
                    fontStyle="bold"
                    fill="rgba(255,255,255,0.8)"
                    wrap="none"
                    ellipsis
                    listening={false}
                />
            ) : null}

            {showCapacity && (
                <>
                    <Rect
                        x={width / 2 - 18}
                        y={height / 2 + 9}
                        width={36}
                        height={capacityFontSize + 6}
                        cornerRadius={3}
                        fill="rgba(0,0,0,0.25)"
                        listening={false}
                    />

                    <Text
                        x={0}
                        y={height / 2 + 10}
                        width={width}
                        height={capacityFontSize + 6}
                        text={capacityLabel}
                        align="center"
                        verticalAlign="middle"
                        fontSize={capacityFontSize}
                        fontStyle="bold"
                        fill="#FFFFFF"
                        listening={false}
                    />
                </>
            )}
        </Group>
    );
}

export default memo(TextShape);
