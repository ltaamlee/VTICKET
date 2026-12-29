import { memo, useRef, useState } from "react";
import {
    Armchair,
    ArrowDown,
    ArrowUp,
    Grid3x3,
    Drama,
    Eye,
    EyeOff,
    Layers,
    Shapes,
    Trash2,
} from "lucide-react";
import ZoneShapeIcon from "../components/ZoneShapeIcon";
import {
    ZONE_SHAPES,
    buildPresetPoints,
} from "../../../../../utils/canvas/shapeGeometry";
import PolygonPresetPicker from "./PolygonPresetPicker";
import { allocateNewZoneIdentities } from "../../../../../utils/seats/zoneIdentity";
import {
    DEFAULT_SHAPE,
    GRID_SIZE,
    PRESET_SIZE_HINT,
    SHAPE_SIZE_HINT,
    TYPE_SIZE_HINT,
    ZONE_COLORS,
    ZONE_TYPES,
} from "../../../../../constants/seatmapConstants";

const inputClass =
    "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-50";

const labelClass = "mb-1.5 block text-xs font-medium text-gray-600";

function SeatMapSidebar({
    // Thông tin sơ đồ
    name,
    onNameChange,
    canvasWidth,
    canvasHeight,
    onCanvasWidthChange,
    onCanvasHeightChange,
    totalSeats: _totalSeats,

    // Thêm khu vực
    zones = [],
    onAddZone,

    // Danh sách lớp / chọn nhanh
    onSelectZone,
    selectedZoneIds = [],
    onReorder,
    onDeleteZone,
}) {
    const [newShape, setNewShape] = useState(DEFAULT_SHAPE);
    const newShapeRef = useRef(DEFAULT_SHAPE);
    const [newPreset, setNewPreset] = useState(null);
    const newPresetRef = useRef(null);

    const handleSelectShape = (shape) => {
        newShapeRef.current = shape;
        setNewShape(shape);

        if (shape !== "POLYGON") {
            newPresetRef.current = null;
            setNewPreset(null);
        }
    };

    const handleSelectPreset = (preset) => {
        newPresetRef.current = preset;
        setNewPreset(preset);

        newShapeRef.current = "POLYGON";
        setNewShape("POLYGON");
    };

    const handleAdd = (type) => {
        const [identity] = allocateNewZoneIdentities(
            zones,
            [{ name: type === "STAGE" ? "Sân khấu" : "Khu vực" }]
        );

        const seq = Number(identity.code.match(/\d+$/)?.[0]) || 1;
        const isFirstStage =
            type === "STAGE" &&
            !zones.some((zone) => zone.type === "STAGE");
        const zoneShape = newShapeRef.current;
        const preset = newPresetRef.current;

        const typeSize = TYPE_SIZE_HINT[type] || TYPE_SIZE_HINT.SEATED;
        const shapeSize =
            SHAPE_SIZE_HINT[zoneShape] ||
            (preset
                ? PRESET_SIZE_HINT[preset]
                : typeSize);

        const offset = seq * GRID_SIZE;

        const width = Math.max(typeSize.width, shapeSize.width);
        const height = Math.max(typeSize.height, shapeSize.height);

        const zoneName = isFirstStage
            ? "Sân khấu"
            : identity.name;

        onAddZone({
            id: `new-${seq}`,
            name: zoneName,
            code: identity.code,
            color:
                type === "STAGE"
                    ? "#334155"
                    : ZONE_COLORS[(seq - 1) % ZONE_COLORS.length],
            type,
            shape: zoneShape,
            price: 0,
            rowCount: type === "SEATED" ? 4 : 0,
            seatPerRow: type === "SEATED" ? 8 : 0,
            capacity: type === "STANDING" ? 50 : 0,
            posX:
                Math.round((40 + (offset % 200)) / GRID_SIZE) * GRID_SIZE,
            posY:
                Math.round((40 + (offset % 160)) / GRID_SIZE) * GRID_SIZE,
            width,
            height,
            rotation: 0,
            level: 1,
            points:
                zoneShape === "POLYGON"
                    ? buildPresetPoints(
                          preset || (type === "STAGE" ? "LETTER_T" : "HEXAGON"),
                          width,
                          height
                      )
                    : null,
            seats: [],
        });
    };

    return (
        <div className="flex h-full flex-col overflow-y-auto">
            <div className="space-y-3 border-b border-gray-100 p-4">
                <div>
                    <label className={labelClass}>
                        Tên sơ đồ{" "}
                        <span className="text-red-500">*</span>
                    </label>

                    <input
                        value={name}
                        onChange={(e) => onNameChange(e.target.value)}
                        placeholder="Ví dụ: Sơ đồ nhà hát Bến Thành"
                        className={inputClass}
                    />
                </div>

                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className={labelClass}>
                            Rộng canvas
                        </label>
                        <input
                            type="number"
                            min="320"
                            max="4000"
                            step="20"
                            value={canvasWidth}
                            onChange={(e) =>
                                onCanvasWidthChange(
                                    Number(e.target.value) || 900
                                )
                            }
                            className={inputClass}
                        />
                    </div>

                    <div>
                        <label className={labelClass}>
                            Cao canvas
                        </label>
                        <input
                            type="number"
                            min="320"
                            max="4000"
                            step="20"
                            value={canvasHeight}
                            onChange={(e) =>
                                onCanvasHeightChange(
                                    Number(e.target.value) || 600
                                )
                            }
                            className={inputClass}
                        />
                    </div>
                </div>
            </div>

            {/* Add zone */}
            <div className="px-4 pt-4">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-800">
                        Thêm khu vực
                    </h3>

                    <span className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-500">
                        {zones.length} khu vực
                    </span>
                </div>

                {/* Add zone button */}
                <div className="mt-3 flex gap-1.5">
                    {ZONE_TYPES.map((type) => (
                        <button
                            key={type.value}
                            type="button"
                            onClick={() => handleAdd(type.value)}
                            title={type.description}
                            className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-gray-200 px-2 py-1.5 text-[11px] font-medium text-gray-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                        >
                            {type.value === "SEATED" && <Armchair size={13} />}
                            {type.value === "STANDING" && (
                                <Grid3x3 size={13} />
                            )}
                            {type.value === "STAGE" && <Drama size={13} />}
                            {type.label}
                        </button>
                    ))}
                </div>

                <p className="mb-1.5 mt-4 flex items-center gap-1 text-[11px] font-medium text-gray-500">
                    <Shapes size={12} />
                    Hình dạng khu vực
                </p>

                <div className="grid grid-cols-4 gap-1.5">
                    {ZONE_SHAPES.map((shape) => (
                        <button
                            key={shape.value}
                            type="button"
                            onClick={() =>
                                handleSelectShape(shape.value)
                            }
                            title={shape.label}
                            className={`flex items-center justify-center rounded-lg border py-1.5 transition ${
                                newShape === shape.value
                                    ? "border-blue-500 bg-blue-50"
                                    : "border-gray-200 bg-white hover:border-gray-300"
                            }`}
                        >
                            <ZoneShapeIcon
                                shape={shape.value}
                                color={
                                    newShape === shape.value
                                        ? "#3b82f6"
                                        : "#94a3b8"
                                }
                                size={20}
                            />
                        </button>
                    ))}
                </div>

                {/* Mẫu đa giác dựng sẵn - sân khấu hình chữ T/U/L */}
                {newShape === "POLYGON" && (
                    <PolygonPresetPicker
                        value={newPreset}
                        onChange={handleSelectPreset}
                    />
                )}
            </div>

            {/* Danh sách lớp / Zone tree */}
            <div className="px-4 py-4">
                <div className="mb-2 flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
                        <Layers size={14} />
                        Danh sách khu vực
                    </h3>
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-500">
                        {zones.length}
                    </span>
                </div>

                {zones.length === 0 ? (
                    <p className="text-xs text-gray-400">
                        Chưa có khu vực. Nhấn một loại khu vực ở trên để thêm.
                    </p>
                ) : (
                    <ul className="space-y-1">
                        {[...zones]
                            .sort(
                                (a, b) =>
                                    (Number(b.zIndex) || 0) -
                                    (Number(a.zIndex) || 0)
                            )
                            .map((zone, displayIndex, list) => (
                                <li
                                    key={zone.id}
                                    className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-xs transition ${
                                        selectedZoneIds.includes(zone.id)
                                            ? "border-blue-300 bg-blue-50 text-blue-800"
                                            : "border-gray-100 bg-white text-gray-700 hover:bg-gray-50"
                                    }`}
                                >
                                    <button
                                        type="button"
                                        onClick={(event) =>
                                            onSelectZone?.(zone.id, {
                                                additive:
                                                    event.shiftKey ||
                                                    event.ctrlKey ||
                                                    event.metaKey,
                                            })
                                        }
                                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                                        title={`Chọn ${zone.name} (Shift để chọn nhiều)`}
                                    >
                                        <ZoneShapeIcon
                                            shape={zone.shape || DEFAULT_SHAPE}
                                            color={zone.color}
                                            size={16}
                                        />
                                        <span className="truncate font-medium">
                                            {zone.name}
                                        </span>
                                        {zone.code && (
                                            <span
                                                className="shrink-0 rounded bg-gray-100 px-1 py-px font-mono text-[9px] font-medium text-gray-500"
                                                title="Mã khu vực dùng để sinh nhãn ghế (tên hiển thị được phép trùng)"
                                            >
                                                {zone.code}
                                            </span>
                                        )}
                                        {zone.isLocked && (
                                            <EyeOff
                                                size={12}
                                                className="shrink-0 text-amber-600"
                                                title="Đang khóa"
                                            />
                                        )}
                                    </button>

                                    <button
                                        type="button"
                                        disabled={displayIndex === 0}
                                        onClick={() =>
                                            onReorder?.("forward", [zone.id])
                                        }
                                        title="Đưa lên 1 lớp"
                                        className="rounded p-0.5 text-gray-400 hover:bg-gray-100 disabled:opacity-30"
                                    >
                                        <ArrowUp size={12} />
                                    </button>
                                    <button
                                        type="button"
                                        disabled={
                                            displayIndex === list.length - 1
                                        }
                                        onClick={() =>
                                            onReorder?.("backward", [zone.id])
                                        }
                                        title="Đưa xuống 1 lớp"
                                        className="rounded p-0.5 text-gray-400 hover:bg-gray-100 disabled:opacity-30"
                                    >
                                        <ArrowDown size={12} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onReorder?.(
                                                zone.isLocked
                                                    ? "unlock"
                                                    : "lock",
                                                [zone.id]
                                            )
                                        }
                                        title={
                                            zone.isLocked
                                                ? "Mở khóa"
                                                : "Khóa khu vực"
                                        }
                                        className="rounded p-0.5 text-gray-400 hover:bg-gray-100"
                                    >
                                        <Eye size={12} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onDeleteZone?.(zone.id)}
                                        title="Xóa khu vực"
                                        className="rounded p-0.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                                    >
                                        <Trash2 size={12} />
                                    </button>
                                </li>
                            ))}
                    </ul>
                )}
            </div>
        </div>
    );
}

function areEqual(prev, next) {
    return (
        prev.name === next.name &&
        prev.canvasWidth === next.canvasWidth &&
        prev.canvasHeight === next.canvasHeight &&
        prev.totalSeats === next.totalSeats &&
        prev.zones === next.zones &&
        prev.selectedZoneIds === next.selectedZoneIds &&
        prev.onNameChange === next.onNameChange &&
        prev.onCanvasWidthChange === next.onCanvasWidthChange &&
        prev.onCanvasHeightChange === next.onCanvasHeightChange &&
        prev.onAddZone === next.onAddZone &&
        prev.onSelectZone === next.onSelectZone &&
        prev.onReorder === next.onReorder &&
        prev.onDeleteZone === next.onDeleteZone
    );
}

export default memo(SeatMapSidebar, areEqual);
