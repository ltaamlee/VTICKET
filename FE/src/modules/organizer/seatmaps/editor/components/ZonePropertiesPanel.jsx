import { useCallback } from "react";
import { X, Trash2, Copy, Lock, Trash } from "lucide-react";
import CurrencyInput from "../../../../../components/common/form/CurrencyInput";
import {
    POLYGON_PRESETS,
    ZONE_SHAPES,
    buildPresetPoints,
} from "../../../../../utils/canvas/shapeGeometry";
import { scalePolygonPoints } from "../../../../../utils/canvas/canvasGeometry";
import ZoneShapeIcon from "./ZoneShapeIcon";
import PolygonPresetPicker from "./PolygonPresetPicker";
import SeatGridPanel from "./SeatGridPanel";
import { lettersToRowLabel } from "../../../../../utils/seats/seatKeys";
import {
    blockSeatCell,
    removeSeatCell,
    restoreSeatCell,
    unblockSeatCell,
} from "../../../../../utils/seats/seatLayout";
import {
    DEFAULT_SHAPE,
    PRESET_SIZE_HINT,
    SHAPE_SIZE_HINT,
    ZONE_TYPES,
} from "../../../../../constants/seatmapConstants";
import { formatVND } from "../../../../../utils/formatCurrency";
import {
    allocateNewZoneIdentities,
    parseZoneCode,
} from "../../../../../utils/seats/zoneIdentity";

const inputClass =
    "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-50";

const labelClass = "mb-1.5 block text-xs font-medium text-gray-600";

/**
 * Panel thuộc tính khu vực, hiển thị bên phải canvas.
 */
export default function ZonePropertiesPanel({
    zone,
    allZones = [],
    selectedCount = 1,
    onChange,
    onClose,
    onDelete,
    onDuplicate,
    seatTool = "none",
    onSeatToolChange,
}) {
    // Công cụ thao tác trên lưới ghế do cha điều khiển để đồng bộ
    // với nút trên thanh công cụ của canvas.
    const handleSeatToolChange = useCallback(
        (next) => {
            onSeatToolChange?.(next);
        },
        [onSeatToolChange]
    );

    /**
     * Đổi tên khu vực -> tự tạo mã hiển thị có đánh số theo chỗ còn trống
     * nếu mã đang trống hoặc vẫn ăn theo tên cũ. Cho phép chỉnh tay sau đó.
     */
    const handleNameChange = useCallback(
        (value) => {
            const currentCode = String(zone.code || "").trim();
            const previousSlug = generateSlug(zone.name || "");
            const autoCode = !currentCode || currentCode === previousSlug;

            let nextCode;
            if (autoCode) {
                const otherZones = allZones.filter(
                    (item) => item.id !== zone.id
                );
                const parsed = parseZoneCode(currentCode);
                const prefix =
                    parsed?.prefix ||
                    generateSlug(value) ||
                    "khuvuc";

                [nextCode] = allocateNewZoneIdentities(
                    otherZones,
                    [{ code: `${prefix}1` }]
                ).map((item) => item.code);
            }

            onChange(zone.id, {
                name: value,
                ...(autoCode && { code: nextCode }),
            });
        },
        [zone.id, zone.name, zone.code, allZones, onChange]
    );

    if (!zone) return null;

    const isStage = zone.type === "STAGE";
    const isMulti = selectedCount > 1;

    /**
     * Xử lý bấm vào 1 ô trong lưới ghế.
     * Bấm lần 2 vào cùng ô sẽ bỏ khoá / khôi phục.
     */
    const handleSeatCellClick = (cell) => {
        if (seatTool === "none") return;

        const blockedSeats = zone.blockedSeats || [];
        const removedSeats = zone.removedSeats || [];

        // Ô đã bị xoá -> luôn cho phép khôi phục, bất kể công cụ nào.
        if (cell.removed) {
            onChange(zone.id, {
                ...restoreSeatCell(blockedSeats, removedSeats, cell.key),
            });

            return;
        }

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

            onChange(zone.id, next);

            return;
        }

        // seatTool === "remove"
        const next = removeSeatCell(
            blockedSeats,
            removedSeats,
            cell.key
        );

        onChange(zone.id, next);
    };

    const handleTypeChange = (type) => {
        onChange(zone.id, {
            type,
            ...(type === "SEATED"
                ? {
                    rowCount: zone.rowCount || 4,
                    seatPerRow: zone.seatPerRow || 8,
                }
                : {}),
            ...(type === "STANDING"
                ? { capacity: zone.capacity || 50 }
                : {}),
            ...(type === "STAGE"
                ? {
                    rowCount: 0,
                    seatPerRow: 0,
                    capacity: 0,
                    price: 0,
                }
                : {}),
        });
    };

    const handleShapeChange = (shape) => {
        const hint = SHAPE_SIZE_HINT[shape];

        const nextWidth = Math.max(
            hint?.width || 0,
            zone.width || 0
        );

        const nextHeight = Math.max(
            hint?.height || 0,
            zone.height || 0
        );

        onChange(zone.id, {
            shape,
            ...(hint
                ? {
                    width: nextWidth,
                    height: nextHeight,
                }
                : {}),
            // Đổi sang hình thường thì xoá đỉnh tùy chỉnh & lỗ.
            ...(shape !== "POLYGON"
                ? { points: null, holes: null }
                : {
                    points:
                        Array.isArray(zone.points) && zone.points.length >= 3
                            ? zone.points
                            : buildPresetPoints(
                                isStage ? "LETTER_T" : "HEXAGON",
                                nextWidth,
                                nextHeight
                            ),
                }),
        });
    };

    /**
     * Áp dụng mẫu đa giác dựng sẵn (chữ T, U, L...) cho khu vực.
     * Toạ độ đỉnh được tính theo kích thước thật của zone.
     */
    const handlePresetChange = (preset) => {
        const hint = PRESET_SIZE_HINT[preset];

        const width = Math.max(
            hint?.width || zone.width || 160,
            zone.width || 0
        );

        const height = Math.max(
            hint?.height || zone.height || 140,
            zone.height || 0
        );

        onChange(zone.id, {
            shape: "POLYGON",
            width,
            height,
            points: buildPresetPoints(preset, width, height),
        });
    };

    /**
     * Đổi kích thước bằng tay -> scale lại đỉnh đa giác theo tỉ lệ mới
     * để hình không bị méo.
     */
    const handleSizeChange = (patch) => {
        const next = { ...patch };

        if (
            zone.shape === "POLYGON" &&
            Array.isArray(zone.points) &&
            zone.points.length >= 3
        ) {
            const oldWidth = zone.width || 1;
            const oldHeight = zone.height || 1;

            const newWidth = Number(next.width) || oldWidth;
            const newHeight = Number(next.height) || oldHeight;

            next.points = scalePolygonPoints(
                zone.points,
                newWidth / oldWidth,
                newHeight / oldHeight,
                newWidth,
                newHeight
            );

            // Các lỗ (hình rỗng) cũng scale theo.
            if (Array.isArray(zone.holes)) {
                next.holes = zone.holes.map((hole) =>
                    scalePolygonPoints(
                        hole,
                        newWidth / oldWidth,
                        newHeight / oldHeight,
                        newWidth,
                        newHeight
                    )
                );
            }
        }

        onChange(zone.id, next);
    };

    /**
     * Đổi số hàng / số ghế mỗi hàng.
     *
     * Các ô đã khoá hoặc đã xoá nằm ngoài lưới mới sẽ bị loại bỏ
     * (tránh tồn đọng key không còn ý nghĩa).
     */
    const handleGridSizeChange = (patch) => {
        const nextRowCount = Math.max(
            0,
            Number(
                patch.rowCount ?? zone.rowCount ?? 0
            ) || 0
        );

        const nextSeatPerRow = Math.max(
            0,
            Number(
                patch.seatPerRow ?? zone.seatPerRow ?? 0
            ) || 0
        );

        // Chỉ giữ lại các ô còn nằm trong lưới mới.
        // Nhãn hàng là CHỮ CÁI (A, B, C...) -> phải đổi sang số
        // để so sánh với rowCount.
        const isInsideGrid = (key) => {
            const [row, col] = String(key)
                .split("|")
                .map((value) => Number(value) || 0);

            const rowNumber = lettersToRowLabel(row);

            return (
                rowNumber >= 1 &&
                rowNumber <= nextRowCount &&
                col >= 1 &&
                col <= nextSeatPerRow
            );
        };

        onChange(zone.id, {
            ...patch,
            rowCount: nextRowCount,
            seatPerRow: nextSeatPerRow,
            // Kích thước ô giữ nguyên -> khối tự phình/co theo lưới.
            // Ô luôn VUÔNG: cạnh = min(rộng/cột, cao/hàng).
            ...(() => {
                const currentRows = Number(zone.rowCount) || 0;
                const currentCols = Number(zone.seatPerRow) || 0;

                if (currentRows === 0 || currentCols === 0) {
                    return {};
                }

                const cell = Math.max(
                    4,
                    Math.floor(
                        Math.min(
                            (Number(zone.width) || 0) / currentCols,
                            (Number(zone.height) || 0) / currentRows
                        )
                    )
                );

                // Làm tròn cạnh ô lên bội số GRID_SIZE (20px) để
                // zone luôn dính lưới và không lẻ tẻ khi vẽ.
                const snappedCell = Math.max(20, Math.ceil(cell / 20) * 20);

                return {
                    width: snappedCell * nextSeatPerRow,
                    height: snappedCell * nextRowCount,
                };
            })(),
            blockedSeats: (zone.blockedSeats || []).filter(
                isInsideGrid
            ),
            removedSeats: (zone.removedSeats || []).filter(
                isInsideGrid
            ),
        });
    };

    const activePreset = (() => {
        if (zone.shape !== "POLYGON") return null;

        const current = zone.points || [];

        if (current.length < 3) return null;

        const match = POLYGON_PRESETS.find((preset) => {
            if (preset.points.length !== current.length) return false;

            return preset.points.every(([px, py], index) => {
                const point = current[index];

                if (!point) return false;

                const width = zone.width || 1;
                const height = zone.height || 1;

                return (
                    Math.abs(point.x - px * width) < 1 &&
                    Math.abs(point.y - py * height) < 1
                );
            });
        });

        return match?.value || null;
    })();

    return (
        <div className="flex h-full flex-col bg-white">
            {/* HEADER */}
            <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2">
                    <ZoneShapeIcon
                        shape={zone.shape || DEFAULT_SHAPE}
                        color={zone.color}
                        size={20}
                    />

                    <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-gray-900">
                            {zone.name || "Khu vực"}
                        </h3>
                        <p className="text-[11px] text-gray-400">
                            {ZONE_TYPES.find(
                                (t) => t.value === zone.type
                            )?.label || "Khác"}
                        </p>
                    </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                    <button
                        type="button"
                        onClick={() => onDuplicate?.(zone.id)}
                        title="Nhân bản khu vực (Ctrl+D)"
                        className="rounded-lg p-1.5 text-gray-400 transition hover:bg-blue-50 hover:text-blue-600"
                    >
                        <Copy size={15} />
                    </button>

                    <button
                        type="button"
                        onClick={() => onDelete?.(zone.id)}
                        title="Xoá khu vực (Delete)"
                        className="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                        <Trash2 size={15} />
                    </button>

                    <button
                        type="button"
                        onClick={onClose}
                        title="Đóng bảng thuộc tính"
                        className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                    >
                        <X size={15} />
                    </button>
                </div>
            </div>

            {/* BODY */}
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden p-4">
                {/* Tên + Mã */}
                <div className="space-y-3">
                    {isMulti && (
                        <div className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] text-blue-700">
                            Đang chọn{" "}
                            <span className="font-bold">
                                {selectedCount}
                            </span>{" "}
                            khu vực. Các thuộc tính bên dưới áp dụng
                            cho khối đầu tiên.
                        </div>
                    )}

                    <div>
                        <label className={labelClass}>Tên khu vực</label>
                        <input
                            value={zone.name}
                            onChange={(e) =>
                                handleNameChange(e.target.value)
                            }
                            className={inputClass}
                        />
                    </div>

                    <div>
                        <label className={labelClass}>Mã hiển thị (tự sinh)</label>
                        <input
                            value={zone.code || ""}
                            placeholder="VD: A1, VIP-1, Tầng 2"
                            onChange={(e) =>
                                onChange(zone.id, {
                                    code: e.target.value,
                                })
                            }
                            className={inputClass}
                        />
                        <p className="mt-1 text-[11px] text-gray-400">
                            Dùng để rút gọn tên khu vực trên sơ đồ. Tự sinh theo tên; bạn có thể sửa tay.
                        </p>
                    </div>
                </div>

                {/* Loại + Hình dạng */}
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className={labelClass}>Loại</label>
                        <select
                            value={zone.type}
                            onChange={(e) =>
                                handleTypeChange(e.target.value)
                            }
                            className={inputClass}
                        >
                            {ZONE_TYPES.map((type) => (
                                <option
                                    key={type.value}
                                    value={type.value}
                                >
                                    {type.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className={labelClass}>Hình dạng</label>
                        <select
                            value={zone.shape || DEFAULT_SHAPE}
                            onChange={(e) =>
                                handleShapeChange(e.target.value)
                            }
                            className={inputClass}
                        >
                            {ZONE_SHAPES.map((shape) => (
                                <option
                                    key={shape.value}
                                    value={shape.value}
                                >
                                    {shape.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {zone.shape === "POLYGON" && (
                    <>
                        <PolygonPresetPicker
                            value={activePreset}
                            onChange={handlePresetChange}
                            label="Mẫu hình dạng"
                            showLabel={false}
                        />

                        <p className="mt-1.5 text-[11px] text-gray-400">
                            Chọn mẫu rồi kéo các đỉnh trên canvas để chỉnh
                            chi tiết.
                        </p>
                    </>
                )}

                {/* Màu */}
                <div>
                    <label className={labelClass}>Màu</label>
                    <div className="flex items-center gap-2">
                        <input
                            type="color"
                            value={zone.color || "#3b82f6"}
                            onChange={(e) =>
                                onChange(zone.id, {
                                    color: e.target.value,
                                })
                            }
                            className="h-[38px] w-14 cursor-pointer rounded-lg border border-gray-200 bg-white px-1"
                        />

                        <input
                            value={zone.color || "#3b82f6"}
                            onChange={(e) =>
                                onChange(zone.id, {
                                    color: e.target.value,
                                })
                            }
                            className={inputClass}
                        />
                    </div>
                </div>

                {/* Ticket price - stage zones don't sell tickets */}
                {!isStage && (
                    <div>
                        <label className={labelClass}>
                            Giá vé (VNĐ)
                        </label>

                        <CurrencyInput
                            value={zone.price || 0}
                            onChange={(price) =>
                                onChange(zone.id, { price })
                            }
                            className={inputClass}
                        />

                        {zone.price > 0 && (
                            <p className="mt-1 text-[11px] text-gray-400">
                                = {formatVND(zone.price)}
                            </p>
                        )}
                    </div>
                )}

                {/* Capacity */}
                {zone.type === "SEATED" && (
                    <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className={labelClass}>
                                    Số hàng
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={zone.rowCount ?? ""}
                                    onChange={(e) =>
                                        handleGridSizeChange({
                                            rowCount: e.target.value,
                                        })
                                    }
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Ghế mỗi hàng
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={zone.seatPerRow ?? ""}
                                    onChange={(e) =>
                                        handleGridSizeChange({
                                            seatPerRow: e.target.value,
                                        })
                                    }
                                    className={inputClass}
                                />
                            </div>
                        </div>

                        {/* Lưới ghế: khoá / xoá từng ô */}
                        <div className="rounded-lg border border-gray-200 bg-white p-3">
                            <div className="mb-2 flex items-center justify-between">
                                <p className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                                    Lưới ghế
                                </p>

                                <div className="flex gap-1">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleSeatToolChange(
                                                seatTool === "block"
                                                    ? "none"
                                                    : "block"
                                            )
                                        }
                                        title="Chế độ khoá ghế"
                                        className={`rounded-md border px-1.5 py-1 text-[10px] font-medium transition ${seatTool === "block"
                                                ? "border-amber-500 bg-amber-50 text-amber-700"
                                                : "border-gray-200 text-gray-500 hover:bg-gray-50"
                                            }`}
                                    >
                                        <Lock size={11} />
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleSeatToolChange(
                                                seatTool === "remove"
                                                    ? "none"
                                                    : "remove"
                                            )
                                        }
                                        title="Chế độ xoá ghế"
                                        className={`rounded-md border px-1.5 py-1 text-[10px] font-medium transition ${seatTool === "remove"
                                                ? "border-red-500 bg-red-50 text-red-700"
                                                : "border-gray-200 text-gray-500 hover:bg-gray-50"
                                            }`}
                                    >
                                        <Trash size={11} />
                                    </button>
                                </div>
                            </div>

                            <SeatGridPanel
                                zone={zone}
                                tool={seatTool}
                                onCellClick={handleSeatCellClick}
                            />

                            <p className="mt-2 text-[10px] leading-relaxed text-gray-400">
                                {seatTool === "block"
                                    ? "Bấm vào ghế để khoá (không bán vé). Bấm lần 2 để bỏ khoá."
                                    : seatTool === "remove"
                                        ? "Bấm vào ô để xoá ghế (tạo hàng so le). Bấm lần 2 để khôi phục."
                                        : "Chọn công cụ khoá hoặc xoá rồi bấm vào ô tương ứng."}
                            </p>
                        </div>

                        {/* Chiều đánh số ghế khi trả vé ngẫu nhiên */}
                        {/* ===== CẤU HÌNH ĐÁNH SỐ GHẾ (CHUẨN PRETIX) ===== */}
                        <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-3">
                            <div className="flex items-center justify-between border-b pb-2 border-gray-100">
                                <span className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                                    🔢 Đánh số ghế tự động
                                </span>
                                <span className="text-[10px] text-blue-600 font-medium bg-blue-50 px-2 py-0.5 rounded">
                                    Pretix Rule
                                </span>
                            </div>

                            {/* 1. Kiểu đánh số */}
                            <div>
                                <label className="mb-1 block text-[11px] font-medium text-gray-500">
                                    Quy luật đánh số
                                </label>
                                <div className="grid grid-cols-2 gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onChange(zone.id, {
                                                numberingMode: "SEQUENTIAL",
                                            })
                                        }
                                        className={`rounded border px-2 py-1.5 text-left text-[11px] transition ${(zone.numberingMode || "SEQUENTIAL") === "SEQUENTIAL"
                                                ? "border-blue-500 bg-blue-50 text-blue-700 font-semibold"
                                                : "border-gray-200 text-gray-600 hover:bg-gray-50"
                                            }`}
                                    >
                                        Tuần tự (1, 2, 3...)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onChange(zone.id, {
                                                numberingMode: "ODD_EVEN_SPLIT",
                                            })
                                        }
                                        className={`rounded border px-2 py-1.5 text-left text-[11px] transition ${zone.numberingMode === "ODD_EVEN_SPLIT"
                                                ? "border-blue-500 bg-blue-50 text-blue-700 font-semibold"
                                                : "border-gray-200 text-gray-600 hover:bg-gray-50"
                                            }`}
                                    >
                                        Chẵn - Lẻ nhà hát
                                    </button>
                                </div>
                            </div>

                            {/* 2. Hướng đánh số ghế & Nhãn hàng */}
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="mb-1 block text-[11px] font-medium text-gray-500">
                                        Hướng số ghế
                                    </label>
                                    <select
                                        value={zone.numberingConfig?.seatDirection || "LTR"}
                                        onChange={(e) =>
                                            onChange(zone.id, {
                                                numberingConfig: {
                                                    ...(zone.numberingConfig || {}),
                                                    seatDirection: e.target.value,
                                                },
                                            })
                                        }
                                        className="w-full rounded border border-gray-200 bg-white px-2 py-1 text-xs text-gray-700 outline-none"
                                    >
                                        <option value="LTR">Trái ➔ Phải</option>
                                        <option value="RTL">Phải ➔ Trái</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-1 block text-[11px] font-medium text-gray-500">
                                        Nhãn hàng
                                    </label>
                                    <select
                                        value={zone.numberingConfig?.rowType || "LETTERS"}
                                        onChange={(e) =>
                                            onChange(zone.id, {
                                                numberingConfig: {
                                                    ...(zone.numberingConfig || {}),
                                                    rowType: e.target.value,
                                                },
                                            })
                                        }
                                        className="w-full rounded border border-gray-200 bg-white px-2 py-1 text-xs text-gray-700 outline-none"
                                    >
                                        <option value="LETTERS">Chữ cái (A, B, C)</option>
                                        <option value="NUMBERS">Số (1, 2, 3)</option>
                                    </select>
                                </div>
                            </div>

                            {/* 3. Bỏ qua số kiêng kị (Skip numbers) */}
                            <div>
                                <label className="mb-1 block text-[11px] font-medium text-gray-500">
                                    Bỏ qua số kiêng kị
                                </label>
                                <div className="flex items-center gap-3">
                                    <label className="inline-flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={(zone.numberingConfig?.skipNumbers || []).includes(13)}
                                            onChange={(e) => {
                                                const prev = zone.numberingConfig?.skipNumbers || [];
                                                const next = e.target.checked
                                                    ? [...new Set([...prev, 13])]
                                                    : prev.filter((n) => n !== 13);
                                                onChange(zone.id, {
                                                    numberingConfig: {
                                                        ...(zone.numberingConfig || {}),
                                                        skipNumbers: next,
                                                    },
                                                });
                                            }}
                                            className="rounded border-gray-300 text-blue-600 focus:ring-0"
                                        />
                                        Bỏ số 13
                                    </label>

                                    <label className="inline-flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={
                                                (zone.numberingConfig?.skipNumbers || []).includes(4) &&
                                                (zone.numberingConfig?.skipNumbers || []).includes(14)
                                            }
                                            onChange={(e) => {
                                                const prev = zone.numberingConfig?.skipNumbers || [];
                                                const next = e.target.checked
                                                    ? [...new Set([...prev, 4, 14])]
                                                    : prev.filter((n) => n !== 4 && n !== 14);
                                                onChange(zone.id, {
                                                    numberingConfig: {
                                                        ...(zone.numberingConfig || {}),
                                                        skipNumbers: next,
                                                    },
                                                });
                                            }}
                                            className="rounded border-gray-300 text-blue-600 focus:ring-0"
                                        />
                                        Bỏ số 4 & 14
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {zone.type === "STANDING" && (
                    <div>
                        <label className={labelClass}>Sức chứa</label>
                        <input
                            type="number"
                            min="0"
                            value={zone.capacity}
                            onChange={(e) =>
                                onChange(zone.id, {
                                    capacity: e.target.value,
                                })
                            }
                            className={inputClass}
                        />
                    </div>
                )}

                {/* Position & size */}
                <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
                        Vị trí & kích thước
                    </p>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className={labelClass}>X (px)</label>
                            <input
                                type="number"
                                value={zone.posX}
                                onChange={(e) =>
                                    onChange(zone.id, {
                                        posX: e.target.value,
                                    })
                                }
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label className={labelClass}>Y (px)</label>
                            <input
                                type="number"
                                value={zone.posY}
                                onChange={(e) =>
                                    onChange(zone.id, {
                                        posY: e.target.value,
                                    })
                                }
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label className={labelClass}>Rộng (px)</label>
                            <input
                                type="number"
                                min="40"
                                value={zone.width}
                                onChange={(e) =>
                                    handleSizeChange({
                                        width: e.target.value,
                                    })
                                }
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label className={labelClass}>Cao (px)</label>
                            <input
                                type="number"
                                min="30"
                                value={zone.height}
                                onChange={(e) =>
                                    handleSizeChange({
                                        height: e.target.value,
                                    })
                                }
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label className={labelClass}>Xoay (độ)</label>
                            <input
                                type="number"
                                min="-180"
                                max="180"
                                value={zone.rotation || 0}
                                onChange={(e) =>
                                    onChange(zone.id, {
                                        rotation: e.target.value,
                                    })
                                }
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label className={labelClass}>Tầng</label>
                            <input
                                type="number"
                                min="1"
                                value={zone.level}
                                onChange={(e) =>
                                    onChange(zone.id, {
                                        level: e.target.value,
                                    })
                                }
                                className={inputClass}
                            />
                        </div>
                    </div>
                </div>

                {/* Seat information */}
                {zone.type === "SEATED" && (
                    <div className="space-y-2 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700">
                        <div>
                            Tổng ghế trong lưới:{" "}
                            <span className="font-bold">
                                {(
                                    (Number(zone.rowCount) || 0) *
                                    (Number(zone.seatPerRow) || 0)
                                ).toLocaleString("vi-VN")}
                            </span>
                        </div>

                        {(zone.blockedSeats?.length > 0 ||
                            zone.removedSeats?.length > 0) && (
                                <div className="space-y-0.5 text-[11px] text-blue-600">
                                    {zone.blockedSeats?.length > 0 && (
                                        <p>
                                            Ghế bị khoá:{" "}
                                            <span className="font-bold">
                                                {zone.blockedSeats.length}
                                            </span>
                                        </p>
                                    )}

                                    {zone.removedSeats?.length > 0 && (
                                        <p>
                                            Ô đã xoá:{" "}
                                            <span className="font-bold">
                                                {zone.removedSeats.length}
                                            </span>
                                        </p>
                                    )}
                                </div>
                            )}
                    </div>
                )}
            </div>
        </div>
    );
}