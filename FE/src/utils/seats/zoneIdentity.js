/**
 * ============================================================
 * TỰ SINH TÊN / MÃ HIỂN THỊ CHO KHU VỰC (ZONE CODE)
 * ============================================================
 * Quy tắc:
 *  - Mã hiển thị luôn có dạng "<prefix><số>" (VD: khuvuc1, A2, VIP-3).
 *  - Khi thêm / nhân bản / copy-paste zone, luôn lấy số nhỏ nhất còn trống
 *    (lấp vào khoảng trống do xóa zone để lại), sau đó mới tăng dần.
 *  - Không bao giờ trùng mã với các zone đang tồn tại trong sơ đồ.
 *  - Tên zone cũng được đánh số theo cùng thứ tự, tránh trùng tên khi
 *    paste sang sơ đồ khác hoặc duplicate nhiều lần.
 */

import { generateSlug } from "../generateSlug";

/** Tách "<prefix><số>" thành prefix và số; trả về null nếu không khớp. */
export function parseZoneCode(code) {
    const raw = String(code || "").trim();
    const match = raw.match(/^(.*?)(\d+)$/);
    if (!match) return null;

    return {
        prefix: match[1],
        number: Number(match[2]),
        digits: match[2].length,
    };
}

/**
 * Chuẩn hoá prefix về dạng slug an toàn để làm mã hiển thị.
 * Ví dụ: "Khu vực " -> "khuvuc", "VIP-" -> "vip", "A" -> "a".
 * Nếu không có chữ cái nào thì dùng "zone".
 */
function normalizePrefix(value) {
    return generateSlug(String(value || "")) || "zone";
}

/**
 * Tách tên hiển thị thành phần chữ và phần số cuối.
 * Ví dụ: "Khu vực 3" -> { base: "Khu vực", number: 3 }.
 */
export function parseZoneName(name) {
    const raw = String(name || "")
        .replace(/\s*\(bản sao(?:\s+\d+)?\)\s*$/i, "")
        .trim();
    const match = raw.match(/^(.*?)(\d+)\s*$/);
    if (!match) return { base: raw, number: null };

    return {
        base: match[1].trim(),
        number: Number(match[2]),
    };
}

/**
 * Chọn số nhỏ nhất chưa dùng trong một nhóm.
 * Ví dụ: đang có 1, 3, 5 -> trả về 2; có 1..3 -> trả về 4.
 */
function getNextAvailableNumber(usedNumbers) {
    let candidate = 1;
    while (usedNumbers.has(candidate)) candidate += 1;
    return candidate;
}

/**
 * Tạo danh sách { name, code } mới cho các zone cần thêm vào sơ đồ.
 *
 * @param {Array} existingZones  Danh sách zone hiện có trong sơ đồ đích.
 * @param {Array} sourceZones    Danh sách zone nguồn (duplicate / clipboard).
 * @returns {Array<{name: string, code: string}>} Song song với sourceZones.
 */
export function allocateNewZoneIdentities(
    existingZones = [],
    sourceZones = []
) {
    const usedCodes = new Set(
        existingZones
            .map((zone) =>
                String(zone?.code || "")
                    .trim()
                    .toLowerCase()
            )
            .filter(Boolean)
    );

    const usedNames = new Set(
        existingZones
            .map((zone) =>
                String(zone?.name || "")
                    .trim()
                    .toLowerCase()
            )
            .filter(Boolean)
    );

    // Gom số đã dùng theo prefix của MÃ và theo phần chữ của TÊN.
    const codeNumbersByPrefix = new Map();
    const nameNumbersByBase = new Map();

    for (const zone of existingZones) {
        const codeParts = parseZoneCode(zone?.code);
        if (codeParts) {
            const prefix = normalizePrefix(codeParts.prefix);
            if (!codeNumbersByPrefix.has(prefix)) {
                codeNumbersByPrefix.set(prefix, new Set());
            }
            codeNumbersByPrefix.get(prefix).add(codeParts.number);
        }

        const nameParts = parseZoneName(zone?.name);
        if (nameParts.base && nameParts.number !== null) {
            const baseKey = nameParts.base.toLowerCase();
            if (!nameNumbersByBase.has(baseKey)) {
                nameNumbersByBase.set(baseKey, new Set());
            }
            nameNumbersByBase.get(baseKey).add(nameParts.number);
        }
    }

    const resolvePrefix = (item) => {
        const parts = parseZoneCode(item?.code);
        if (parts) return normalizePrefix(parts.prefix);

        const nameParts = parseZoneName(item?.name);
        return normalizePrefix(nameParts.base) || "khuvuc";
    };

    const resolveNameBase = (item) => {
        const parsed = parseZoneName(item?.name);
        return parsed.base || "Khu vực";
    };

    const assigned = [];

    for (const item of sourceZones) {
        // 1) Chọn số cho MÃ hiển thị theo prefix, lấp khoảng trống do xoá.
        const codePrefix = resolvePrefix(item);
        const usedCodeNumbers =
            codeNumbersByPrefix.get(codePrefix) || new Set();

        let number = getNextAvailableNumber(usedCodeNumbers);

        // Phòng mã tự sửa tay có dạng khác "<prefix><số>".
        let code = `${codePrefix}${number}`;
        let lowerCode = code.toLowerCase();
        while (usedCodes.has(lowerCode)) {
            number += 1;
            code = `${codePrefix}${number}`;
            lowerCode = code.toLowerCase();
        }

        usedCodeNumbers.add(number);
        codeNumbersByPrefix.set(codePrefix, usedCodeNumbers);
        usedCodes.add(lowerCode);

        // 2) Chọn số cho TÊN theo phần chữ của tên (độc lập với mã),
        //    để "Khu vực 3" + "Khu vực 1" -> "Khu vực 2", không thành "Khu vực 3 2".
        const nameBase = resolveNameBase(item);
        const nameKey = nameBase.toLowerCase();
        const usedNameNumbers =
            nameNumbersByBase.get(nameKey) || new Set();
        const nameNumber = getNextAvailableNumber(usedNameNumbers);

        usedNameNumbers.add(nameNumber);
        nameNumbersByBase.set(nameKey, usedNameNumbers);

        let finalName = `${nameBase} ${nameNumber}`;
        let suffix = 2;
        while (usedNames.has(finalName.toLowerCase())) {
            finalName = `${nameBase} ${nameNumber} (${suffix})`;
            suffix += 1;
        }
        usedNames.add(finalName.toLowerCase());

        assigned.push({ name: finalName, code });
    }

    return assigned;
}
