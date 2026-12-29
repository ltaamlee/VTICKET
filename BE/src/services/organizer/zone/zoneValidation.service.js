const { convertSeatKeys } = require("../../../utils/seatNumbering");
const generateSlug = require("../../../utils/generateSlug");

const BaseService = require("../../public/base.service");

const {
    ZONE_TYPES: ZONE_TYPE_VALUES,
    ZONE_SHAPES: ZONE_SHAPE_VALUES,
} = require("../../../shared/constants");

const NUMBERING_MODES = ["SEQUENTIAL", "ODD_EVEN_SPLIT", "CUSTOM"];
const DEFAULT_NUMBERING_MODE = "SEQUENTIAL";
const ID_REGEX = /^[a-fA-F0-9]{24}$/;

function isPlainObject(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function trimToNull(value) {
    return typeof value === "string" && value.trim() ? value.trim() : null;
}

function parsePoint(point) {
    const x = Number(point?.x);
    const y = Number(point?.y);
    return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
}

/** Chuẩn hoá mảng điểm phẳng (points), trả về null nếu < 3 đỉnh hợp lệ. */
function normalizePoints(points) {
    if (!Array.isArray(points)) return null;

    const parsed = points.map(parsePoint).filter(Boolean);
    return parsed.length >= 3 ? parsed : null;
}

/** Chuẩn hoá mảng vòng lỗ (holes), bỏ vòng < 3 đỉnh. */
function normalizeRings(rings) {
    if (!Array.isArray(rings)) return null;

    const parsed = rings
        .map((ring) => (Array.isArray(ring) ? normalizePoints(ring) : null))
        .filter(Boolean);

    return parsed.length > 0 ? parsed : null;
}

/** Chuẩn hoá cấu hình đánh số ghế (Pretix), trả về undefined nếu rỗng. */
function normalizeNumberingConfig(config) {
    if (!isPlainObject(config)) return undefined;

    const normalized = {};

    if (config.seatDirection === "LTR" || config.seatDirection === "RTL") {
        normalized.seatDirection = config.seatDirection;
    }

    if (config.rowType === "LETTERS" || config.rowType === "NUMBERS") {
        normalized.rowType = config.rowType;
    }

    if (config.reverseRows === true) {
        normalized.reverseRows = true;
    }

    const startNumber = Number(config.startNumber);
    if (config.startNumber !== undefined && Number.isFinite(startNumber)) {
        normalized.startNumber = Math.max(1, Math.floor(startNumber));
    }

    if (Array.isArray(config.skipNumbers)) {
        const skipNumbers = [
            ...new Set(
                config.skipNumbers
                    .map(Number)
                    .filter((n) => Number.isFinite(n) && n >= 1)
            ),
        ];
        if (skipNumbers.length > 0) normalized.skipNumbers = skipNumbers;
    }

    if (isPlainObject(config.labels)) {
        normalized.labels = config.labels;
    }

    return Object.keys(normalized).length > 0 ? normalized : undefined;
}

/** Tách metadata đánh số từ originParts dạng object (zone cũ lưu trong DB). */
function getOriginNumbering(originParts) {
    return isPlainObject(originParts) && isPlainObject(originParts.__numbering)
        ? originParts.__numbering
        : null;
}

class ZoneValidationService extends BaseService {
    isValidId(id) {
        return typeof id === "string" && ID_REGEX.test(id);
    }

    normalizeNumber(value, fallback = 0) {
        const number = Number(value);
        return Number.isFinite(number) ? number : fallback;
    }

    normalizeSeatKeys(keys) {
        if (!Array.isArray(keys)) return [];

        const cleaned = convertSeatKeys(keys).filter(
            (key) => typeof key === "string" && key.includes("|")
        );

        return [...new Set(cleaned)];
    }

    /** Kiểm tra trùng key và thu thập các khoá ghế đã có. */
    validateSeats(seats, zoneName) {
        const seatKeys = new Set();

        for (const seat of seats) {
            const rowLabel = typeof seat?.rowLabel === "string"
                ? seat.rowLabel.trim()
                : "";
            const seatNumber =
                typeof seat?.seatNumber === "string" ||
                typeof seat?.seatNumber === "number"
                    ? String(seat.seatNumber).trim()
                    : "";

            if (!rowLabel || !seatNumber) {
                this.throwError(
                    `Ghế trong khu vực "${zoneName}" thiếu thông tin hàng hoặc số ghế`
                );
            }

            const key = `${rowLabel}|${seatNumber}`;
            if (seatKeys.has(key)) {
                this.throwError(`Ghế ${key} bị trùng trong khu vực "${zoneName}"`);
            }
            seatKeys.add(key);
        }

        return seatKeys;
    }

    /** Tính sức chứa: ưu tiên danh sách seats do client sinh, fallback rowCount * seatPerRow. */
    calculateCapacity({
        type,
        seats,
        rowCount,
        seatPerRow,
        removedSeats,
        blockedSeats,
        capacityInput,
        zoneName,
    }) {
        if (type === "STANDING") {
            const capacity = Math.max(
                0,
                Math.floor(this.normalizeNumber(capacityInput))
            );

            if (capacity < 1) {
                this.throwError(
                    `Khu vực đứng "${zoneName}" cần có sức chứa lớn hơn 0`
                );
            }
            return capacity;
        }

        if (type !== "SEATED") return 0;

        const hasExplicitSeats = seats.length > 0;
        const totalSeats = hasExplicitSeats
            ? seats.length
            : rowCount * seatPerRow;
        const removedCount = hasExplicitSeats ? 0 : removedSeats.length;

        let blockedCount;
        if (hasExplicitSeats) {
            const blockedSet = new Set(blockedSeats);
            blockedCount = seats.filter(
                (seat) =>
                    seat?.status === "BLOCKED" ||
                    blockedSet.has(
                        `${String(seat.rowLabel).trim()}|${String(seat.seatNumber).trim()}`
                    )
            ).length;
        } else {
            const removedSet = new Set(removedSeats);
            blockedCount = blockedSeats.filter(
                (key) => !removedSet.has(key)
            ).length;
        }

        return Math.max(0, totalSeats - removedCount - blockedCount);
    }

    normalizeZoneItem(zone, index) {
        const name = typeof zone?.name === "string" ? zone.name.trim() : "";
        if (!name) {
            this.throwError(`Khu vực thứ ${index + 1} cần có tên`);
        }

        const type = ZONE_TYPE_VALUES.includes(zone?.type)
            ? zone.type
            : "SEATED";
        const isSeated = type === "SEATED";

        const rowCount = isSeated
            ? Math.floor(this.normalizeNumber(zone?.rowCount))
            : 0;
        const seatPerRow = isSeated
            ? Math.floor(this.normalizeNumber(zone?.seatPerRow))
            : 0;

        if (rowCount < 0 || seatPerRow < 0) {
            this.throwError(`Khu vực "${name}" có số lượng không hợp lệ`);
        }
        if (isSeated && (rowCount < 1 || seatPerRow < 1)) {
            this.throwError(`Khu vực "${name}" cần ít nhất một hàng và một ghế`);
        }

        const shape = ZONE_SHAPE_VALUES.includes(zone?.shape)
            ? zone.shape
            : "RECTANGLE";

        const removedSeats = isSeated
            ? this.normalizeSeatKeys(zone?.removedSeats)
            : [];
        const blockedSeats = isSeated
            ? this.normalizeSeatKeys(zone?.blockedSeats)
            : [];

        const points = normalizePoints(zone?.points);
        const holes = normalizeRings(zone?.holes);

        const rawOriginParts = Array.isArray(zone?.originParts)
            ? zone.originParts.filter(
                (part) => part && typeof part === "object"
            )
            : null;
        const originNumbering = getOriginNumbering(zone?.originParts);

        const numberingMode = NUMBERING_MODES.includes(zone?.numberingMode)
            ? zone.numberingMode
            : NUMBERING_MODES.includes(originNumbering?.mode)
              ? originNumbering.mode
              : DEFAULT_NUMBERING_MODE;

        const numberingConfig = normalizeNumberingConfig(
            isPlainObject(zone?.numberingConfig)
                ? zone.numberingConfig
                : originNumbering?.config
        );

        const seats = isSeated && Array.isArray(zone?.seats) ? zone.seats : [];
        this.validateSeats(seats, name);
        const capacity = this.calculateCapacity({
            type,
            seats,
            rowCount,
            seatPerRow,
            removedSeats,
            blockedSeats,
            capacityInput: zone?.capacity,
            zoneName: name,
        });

        // Chỉ ghi __numbering vào originParts khi khác mặc định để
        // không làm nhiễu dữ liệu originParts của zone cũ.
        const hasNumberingOverride =
            numberingMode !== DEFAULT_NUMBERING_MODE ||
            Boolean(numberingConfig);
        const originParts = hasNumberingOverride
            ? {
                ...(rawOriginParts
                    ? { parts: rawOriginParts }
                    : isPlainObject(zone?.originParts)
                      ? zone.originParts
                      : {}),
                __numbering: {
                    mode: numberingMode,
                    config: numberingConfig || {},
                },
            }
            : rawOriginParts;

        return {
            name,
            code: trimToNull(zone?.code),
            color: trimToNull(zone?.color),
            type,
            shape,
            price: type === "STAGE"
                ? 0
                : Math.max(0, Math.round(this.normalizeNumber(zone?.price))),
            rowCount,
            seatPerRow,
            capacity,
            posX: this.normalizeNumber(zone?.posX),
            posY: this.normalizeNumber(zone?.posY),
            width: Math.max(1, this.normalizeNumber(zone?.width, 120)),
            height: Math.max(1, this.normalizeNumber(zone?.height, 60)),
            rotation: this.normalizeNumber(zone?.rotation),
            points,
            holes,
            originParts,
            removedSeats,
            blockedSeats,
            numberingMode,
            numberingConfig,
            seatNumbering: isSeated && zone?.seatNumbering === "COLUMN"
                ? "COLUMN"
                : "ROW",
            combineGroupId: trimToNull(zone?.combineGroupId),
            groupId: trimToNull(zone?.groupId),
            zIndex: Number.isFinite(Number(zone?.zIndex))
                ? Math.round(Number(zone.zIndex))
                : index,
            flipX: zone?.flipX === true,
            flipY: zone?.flipY === true,
            isLocked: zone?.isLocked === true,
            level: Math.max(1, Math.floor(this.normalizeNumber(zone?.level, 1))),
            seats,
        };
    }

    /**
     * Chuẩn hoá `code` của toàn bộ zone*/
    ensureUniqueZoneCodes(zones) {
        const usedCodes = new Set();
        const numbersByPrefix = new Map();

        const normalizePrefix = (value) =>
            generateSlug(String(value || "")).replace(/-/g, "") || "zone";

        const parseParts = (code) => {
            const match = String(code || "").trim().match(/^(.*?)(\d+)$/);
            return match
                ? { prefix: normalizePrefix(match[1]), number: Number(match[2]) }
                : null;
        };

        // Ghi nhận trước mọi mã hợp lệ để lấp số trống chính xác.
        zones.forEach((zone) => {
            const parts = parseParts(zone?.code);
            if (!parts) return;
            if (!numbersByPrefix.has(parts.prefix)) {
                numbersByPrefix.set(parts.prefix, new Set());
            }
            numbersByPrefix.get(parts.prefix).add(parts.number);
        });

        return zones.map((zone) => {
            const requested = String(zone?.code || "").trim();
            const lowerRequested = requested.toLowerCase();

            if (requested && !usedCodes.has(lowerRequested)) {
                usedCodes.add(lowerRequested);
                return { ...zone, code: requested };
            }

            // Tách số cuối khỏi tên; nếu trùng thì tăng tiếp.
            const cleanedName = String(zone?.name || "")
                .replace(/\s*\(bản sao(?:\s+\d+)?\)\s*$/i, "")
                .trim();
            const preferredMatch = cleanedName.match(/(\d+)\s*$/);
            const preferredNumber = preferredMatch
                ? Number(preferredMatch[1])
                : null;
            // Tên có chữ số ở giữa (VD "GALAXY1A"): giữ nguyên slug, trùng mới thêm hậu tố.
            if (!preferredMatch && /\d/.test(cleanedName)) {
                const baseSlug = normalizePrefix(cleanedName || requested);
                let slugCode = baseSlug;
                let suffix = 2;
                while (usedCodes.has(slugCode.toLowerCase())) {
                    slugCode = `${baseSlug}${suffix}`;
                    suffix += 1;
                }
                usedCodes.add(slugCode.toLowerCase());
                return { ...zone, code: slugCode };
            }

            const nameBase = cleanedName.replace(/\d+\s*$/, "").trim();
            const prefix = normalizePrefix(nameBase || requested);
            if (!numbersByPrefix.has(prefix)) {
                numbersByPrefix.set(prefix, new Set());
            }
            const usedNumbers = numbersByPrefix.get(prefix);

            // Có số cuối: bắt đầu từ đúng số đó, trùng thì tăng tiếp.
            // Không có: từ số nhỏ nhất còn trống.
            let number =
                Number.isInteger(preferredNumber) && preferredNumber >= 1
                    ? preferredNumber
                    : 1;
            while (usedNumbers.has(number)) number += 1;

            let code = `${prefix}${number}`;
            while (usedCodes.has(code.toLowerCase())) {
                number += 1;
                code = `${prefix}${number}`;
            }

            usedNumbers.add(number);
            usedCodes.add(code.toLowerCase());
            return { ...zone, code };
        });
    }

    normalizeZones(zones) {
        if (!Array.isArray(zones) || zones.length === 0) {
            this.throwError("Sơ đồ ghế cần ít nhất một khu vực");
        }

        return this.ensureUniqueZoneCodes(
            zones.map((zone, index) => this.normalizeZoneItem(zone, index))
        );
    }

    normalizeZone(zone) {
        return this.normalizeZones([zone])[0];
    }
}

module.exports = new ZoneValidationService();
