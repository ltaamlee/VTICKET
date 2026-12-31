/**
 * ============================================================
 * TÊN HIỂN THỊ vs MÃ KHU VỰC (ZONE NAME vs ZONE CODE)
 * ============================================================
 * Tách rõ 2 vai trò để không phải nhồi số vào tên:
 *  - name: Tên zone, được phép trùng tên
 *    VD: hai zone cùng hiển thị "GALAXY".
 *  - code: mã định danh zone và sinh nhãn ghế cho khách. Luôn có dạng "<prefix><số>".
 *    VD: "galaxy1", "galaxy2" -> nhãn ghế "galaxy1 · A12".
 * Khi thêm / nhân bản / copy-paste zone, code sẽ được cấp tăng dần từ số trước đó
 */

import { generateSlug } from "../generateSlug";

/** Mã dùng để nhận diện zone & sinh nhãn ghế*/
export function getZoneCode(zone) {
    return (
        String(zone?.code || "").trim() || String(zone?.name || "").trim()
    );
}

/** Nhãn ghế đầy đủ cho khách: "<mã zone> · <hàng><số>", VD "galaxy1 · A12". */
export function formatSeatLabel(zone, rowLabel, seatNumber) {
    const code = getZoneCode(zone);
    const seat = `${rowLabel ?? ""}${seatNumber ?? ""}`.trim();
    return [code, seat].filter(Boolean).join(" · ");
}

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
    return generateSlug(String(value || "")).replace(/-/g, "") || "zone";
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

    // Gom số đã dùng theo prefix của MÃ. TÊN không còn được đánh số
    // để tránh trùng: tên hiển thị được phép trùng nhau (VD cả hai
    // zone đều hiển thị "GALAXY"), việc phân biệt do `code` đảm nhiệm.
    const codeNumbersByPrefix = new Map();

    for (const zone of existingZones) {
        const codeParts = parseZoneCode(zone?.code);
        if (codeParts) {
            const prefix = normalizePrefix(codeParts.prefix);
            if (!codeNumbersByPrefix.has(prefix)) {
                codeNumbersByPrefix.set(prefix, new Set());
            }
            codeNumbersByPrefix.get(prefix).add(codeParts.number);
        }
    }

    // Sinh mã slug
    const resolvePrefix = (item) => {
        const nameParts = parseZoneName(item?.name);
        if (nameParts.base) {
            return normalizePrefix(nameParts.base);
        }

        const parts = parseZoneCode(item?.code);
        if (parts) return normalizePrefix(parts.prefix);

        return "khuvuc";
    };

    const assigned = [];

    for (const item of sourceZones) {
        // Cấp lại zone code theo stt, ưu tiên bám sát tên hiển thị:
        //  - Tên có SỐ CUỐI ("Người ấy 3", "GALAXY 2"): dùng đúng số đó
        //    ("nguoiay3"). Trùng mới tăng tiếp từ số đó ("nguoiay4"),
        //    KHÔNG rơi xuống số trống nhỏ nhất ("nguoiay1") gây lệch slug.
        //  - Tên có chữ số nhưng kết thúc bằng chữ ("GALAXY1A"): dùng
        //    nguyên slug của tên ("galaxy1a"). Trùng mới thêm hậu tố
        //    tăng dần ("galaxy1a2"), KHÔNG cộng thêm số đầu thành
        //    "galaxy1a1".
        //  - Tên không có chữ số ("GALAXY"): "<slug><số nhỏ nhất còn trống>".
        const nameInfo = parseZoneName(item?.name);
        const hasTrailingNumber =
            Number.isInteger(nameInfo?.number) && nameInfo.number >= 1;
        const nameContainsDigit = /\d/.test(String(item?.name || ""));

        if (!hasTrailingNumber && nameContainsDigit) {
            const baseSlug = normalizePrefix(item?.name);
            let code = baseSlug;
            let suffix = 2;
            while (usedCodes.has(code.toLowerCase())) {
                code = `${baseSlug}${suffix}`;
                suffix += 1;
            }
            usedCodes.add(code.toLowerCase());

            const finalNameForSlugBranch =
                String(item?.name || "").trim() || "Khu vực";
            assigned.push({ name: finalNameForSlugBranch, code });
            continue;
        }

        const codePrefix = resolvePrefix(item);
        const usedCodeNumbers =
            codeNumbersByPrefix.get(codePrefix) || new Set();

        let number;
        if (hasTrailingNumber) {
            number = nameInfo.number;
            while (usedCodeNumbers.has(number)) number += 1;
        } else {
            number = getNextAvailableNumber(usedCodeNumbers);
        }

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

        const finalName =
            String(item?.name || "").trim() || "Khu vực";

        assigned.push({ name: finalName, code });
    }

    return assigned;
}
