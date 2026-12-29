// REMOVE SEAT
import { createKeySet, rowLabelToLetters } from "./seatKeys";

/**
 * Dựng danh sách lỗ tương ứng với từng ô ghế đã xoá.
 *
 * @returns {Array<Array<[number, number]>>} mỗi lỗ là 4 đỉnh [x, y]
 */
export function buildRemovedSeatHoles({
    rowCount = 0,
    seatPerRow = 0,
    width = 0,
    height = 0,
    removedSeats = [],
    gap = 0,
}) {
    const rows = Math.max(0, Number(rowCount) || 0);
    const cols = Math.max(0, Number(seatPerRow) || 0);
    const zoneW = Math.max(0, Number(width) || 0);
    const zoneH = Math.max(0, Number(height) || 0);

    if (rows === 0 || cols === 0 || zoneW === 0 || zoneH === 0) {
        return [];
    }

    const removed = createKeySet(removedSeats);

    if (removed.size === 0) return [];

    const cell = Math.max(
        4,
        Math.floor(Math.min(zoneW / cols, zoneH / rows))
    );
    const gridW = cell * cols;
    const gridH = cell * rows;
    const originX = Math.round((zoneW - gridW) / 2);
    const originY = Math.round((zoneH - gridH) / 2);
    const halfGap = gap / 2;
    const holes = [];

    for (let row = 0; row < rows; row += 1) {
        const rowLabel = rowLabelToLetters(row + 1);

        for (let col = 0; col < cols; col += 1) {
            const key = `${rowLabel}|${col + 1}`;

            // Hỗ trợ cả key dạng chữ ("A|3") lẫn số hàng ("1|3").
            const isRemoved =
                removed.has(key) ||
                removed.has(`${row + 1}|${col + 1}`);

            if (!isRemoved) continue;

            const x = originX + col * cell + halfGap;
            const y = originY + row * cell + halfGap;
            const size = Math.max(1, cell - gap);

            holes.push([
                [x, y],
                [x + size, y],
                [x + size, y + size],
                [x, y + size],
            ]);
        }
    }

    return holes;
}

/**
 * Gộp lỗ của zone (nếu có) với các lỗ sinh ra từ ô đã xoá.
 */
export function mergeZoneHoles(existingHoles, removedSeatHoles) {
    const base = Array.isArray(existingHoles) ? existingHoles : [];
    const extra = Array.isArray(removedSeatHoles)
        ? removedSeatHoles
        : [];

    if (extra.length === 0) return base.length ? base : null;

    return [...base, ...extra];
}
