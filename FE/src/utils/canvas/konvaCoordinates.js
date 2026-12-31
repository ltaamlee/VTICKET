/**
 * ============================================================
 * TOÁ ĐỘ CANVAS (KONVA)
 * ============================================================
 *
 * Tiện ích chuyển đổi toạ độ giữa:
 *  - Stage (pixel màn hình, đã áp zoom/pan)
 *  - Canvas (toạ độ logic của sơ đồ, 0..canvasWidth)
 *
 * Khi Stage nằm trong vùng cuộn native (overflow: auto), toạ độ
 * con trỏ từ Konva đã trừ scrollLeft/scrollTop của phần tử chứa.
 */

/**
 * Chuyển toạ độ Stage (pixel) sang toạ độ canvas.
 *
 * @param {Konva.Stage} stage
 * @param {{x:number,y:number}} pointer toạ độ con trỏ trên stage
 * @returns {{x:number,y:number}} toạ độ trên canvas
 */
function stageToCanvasPoint(stage, pointer) {
    if (!stage || !pointer) return { x: 0, y: 0 };

    const transform = stage.getAbsoluteTransform().copy();

    transform.invert();

    const point = transform.point(pointer);

    return { x: point.x, y: point.y };
}

/**
 * Lấy toạ độ con trỏ hiện tại trên canvas.
 * Dùng pointermove toàn cục khi kéo nên tự tính theo rect của stage
 * (Konva chỉ cập nhật getPointerPosition() khi sự kiện đi qua stage).
 */
export function getCanvasPointer(stage) {
    if (!stage) return { x: 0, y: 0 };

    const pointer = stage.getPointerPosition();

    if (pointer) return stageToCanvasPoint(stage, pointer);

    const lastPos = stage.getStage?.()?.pointerPos;

    return stageToCanvasPoint(stage, lastPos);
}

/**
 * Tính toạ độ canvas từ toạ độ client (clientX / clientY), dùng cho
 * các listener gắn trên window trong lúc kéo.
 */
export function clientToCanvasPoint(stage, clientX, clientY) {
    if (!stage) return { x: 0, y: 0 };

    const rect = stage.container()?.getBoundingClientRect();

    if (!rect) return { x: 0, y: 0 };

    return stageToCanvasPoint(stage, {
        x: clientX - rect.left,
        y: clientY - rect.top,
    });
}

/**
 * Tạo hình chữ nhật từ 2 điểm (dùng cho vùng kéo chọn).
 */
export function rectFromPoints(start, end) {
    return {
        x: Math.min(start.x, end.x),
        y: Math.min(start.y, end.y),
        width: Math.abs(end.x - start.x),
        height: Math.abs(end.y - start.y),
    };
}

/**
 * Khoảng cách góc (độ) giữa 2 vector từ tâm.
 */
export function angleBetween(center, point) {
    return (
        (Math.atan2(point.y - center.y, point.x - center.x) * 180) /
        Math.PI
    );
}

/**
 * Chuẩn hoá góc về khoảng (-180, 180].
 */
export function normalizeAngle(angle) {
    return (((angle + 180) % 360) + 360) % 360 - 180;
}
