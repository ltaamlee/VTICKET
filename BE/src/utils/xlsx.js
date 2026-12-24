/**
 * Xuất Excel (.xlsx) tối giản, không cần thư viện ngoài.
 *
 * Một file .xlsx là một gói ZIP chứa các file XML. Ở đây dữ liệu báo cáo không
 * lớn nên ZIP được ghi ở chế độ "store" (không nén) để tránh phải thêm thư viện
 * nén/zip. Chuỗi được ghi dưới dạng inlineStr nên không cần bảng sharedStrings.
 */

const CRC_TABLE = (() => {
    const table = new Int32Array(256);
    for (let n = 0; n < 256; n += 1) {
        let value = n;
        for (let k = 0; k < 8; k += 1) {
            value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
        }
        table[n] = value;
    }
    return table;
})();

function crc32(buffer) {
    let crc = -1;
    for (let index = 0; index < buffer.length; index += 1) {
        crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ buffer[index]) & 0xff];
    }
    return (crc ^ -1) >>> 0;
}

function dosDateTime(date = new Date()) {
    const time =
        ((date.getHours() & 31) << 11) |
        ((date.getMinutes() & 63) << 5) |
        (Math.floor(date.getSeconds() / 2) & 31);
    const day =
        (((date.getFullYear() - 1980) & 127) << 9) |
        (((date.getMonth() + 1) & 15) << 5) |
        (date.getDate() & 31);
    return { time, day };
}

/** Tạo file ZIP (không nén) từ danh sách [{ name, data: Buffer }]. */
function createZip(files) {
    const localParts = [];
    const centralParts = [];
    const { time, day } = dosDateTime();
    let offset = 0;

    for (const file of files) {
        const name = Buffer.from(file.name, "utf8");
        const data = file.data;
        const crc = crc32(data);

        const local = Buffer.alloc(30);
        local.writeUInt32LE(0x04034b50, 0);
        local.writeUInt16LE(20, 4);
        local.writeUInt16LE(0x0800, 6); // tên file UTF-8
        local.writeUInt16LE(0, 8); // store
        local.writeUInt16LE(time, 10);
        local.writeUInt16LE(day, 12);
        local.writeUInt32LE(crc, 14);
        local.writeUInt32LE(data.length, 18);
        local.writeUInt32LE(data.length, 22);
        local.writeUInt16LE(name.length, 26);
        local.writeUInt16LE(0, 28);
        localParts.push(local, name, data);

        const central = Buffer.alloc(46);
        central.writeUInt32LE(0x02014b50, 0);
        central.writeUInt16LE(20, 4);
        central.writeUInt16LE(20, 6);
        central.writeUInt16LE(0x0800, 8);
        central.writeUInt16LE(0, 10);
        central.writeUInt16LE(time, 12);
        central.writeUInt16LE(day, 14);
        central.writeUInt32LE(crc, 16);
        central.writeUInt32LE(data.length, 20);
        central.writeUInt32LE(data.length, 24);
        central.writeUInt16LE(name.length, 28);
        central.writeUInt16LE(0, 30);
        central.writeUInt16LE(0, 32);
        central.writeUInt16LE(0, 34);
        central.writeUInt16LE(0, 36);
        central.writeUInt32LE(0, 38);
        central.writeUInt32LE(offset, 42);
        centralParts.push(central, name);

        offset += local.length + name.length + data.length;
    }

    const central = Buffer.concat(centralParts);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(0, 4);
    end.writeUInt16LE(0, 6);
    end.writeUInt16LE(files.length, 8);
    end.writeUInt16LE(files.length, 10);
    end.writeUInt32LE(central.length, 12);
    end.writeUInt32LE(offset, 16);
    end.writeUInt16LE(0, 20);

    return Buffer.concat([...localParts, central, end]);
}

const XML_ESCAPE = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };

function escapeXml(value) {
    return String(value ?? "")
        .replace(/[&<>"']/g, (char) => XML_ESCAPE[char])
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}

function columnLetter(index) {
    let result = "";
    let current = index;
    do {
        result = String.fromCharCode(65 + (current % 26)) + result;
        current = Math.floor(current / 26) - 1;
    } while (current >= 0);
    return result;
}

function cellXml(reference, value, styleId = 0) {
    const style = styleId ? ` s="${styleId}"` : "";
    if (typeof value === "number" && Number.isFinite(value)) {
        return `<c r="${reference}"${style}><v>${value}</v></c>`;
    }
    if (value === null || value === undefined || value === "") return "";
    return `<c r="${reference}"${style} t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
}

function buildSheetXml(table) {
    const header = table.columns
        .map((label, index) => cellXml(`${columnLetter(index)}1`, label, 1))
        .join("");
    const rows = table.rows.map((row, rowIndex) => {
        const rowNumber = rowIndex + 2;
        const cells = row
            .map((value, columnIndex) => cellXml(`${columnLetter(columnIndex)}${rowNumber}`, value))
            .join("");
        return `<row r="${rowNumber}">${cells}</row>`;
    });
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        `<sheetData><row r="1">${header}</row>${rows.join("")}</sheetData>` +
        "</worksheet>"
    );
}

function sanitizeSheetName(name, index, used) {
    const fallback = `Sheet${index + 1}`;
    let cleaned = String(name || fallback)
        .replace(/[\\/?*[\]:]/g, " ")
        .trim()
        .slice(0, 31) || fallback;
    let candidate = cleaned;
    let suffix = 2;
    while (used.has(candidate.toLowerCase())) {
        const tail = ` (${suffix})`;
        candidate = `${cleaned.slice(0, 31 - tail.length)}${tail}`;
        suffix += 1;
    }
    used.add(candidate.toLowerCase());
    return candidate;
}

const STYLES_XML =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
    '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
    '<borders count="1"><border/></borders>' +
    '<cellStyleXfs count="1"><xf/></cellStyleXfs>' +
    '<cellXfs count="2"><xf xfId="0"/><xf fontId="1" xfId="0" applyFont="1"/></cellXfs>' +
    "</styleSheet>";

/**
 * Tạo file .xlsx nhiều sheet.
 * @param {Array<{ name: string, columns: string[], rows: Array<Array<string|number>> }>} sheets
 * @returns {Buffer}
 */
function createXlsx(sheets) {
    if (!Array.isArray(sheets) || sheets.length === 0) {
        throw new Error("Cần ít nhất một sheet để xuất Excel");
    }
    const used = new Set();
    const normalized = sheets.map((sheet, index) => ({
        name: sanitizeSheetName(sheet.name, index, used),
        columns: sheet.columns || [],
        rows: sheet.rows || [],
    }));

    const count = normalized.length;
    const overrides = normalized
        .map(
            (_, index) =>
                `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
        )
        .join("");

    const contentTypes =
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        overrides +
        "</Types>";

    const rootRels =
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        "</Relationships>";

    const workbookSheets = normalized
        .map(
            (sheet, index) =>
                `<sheet name="${escapeXml(sheet.name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`
        )
        .join("");

    const workbook =
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        `<sheets>${workbookSheets}</sheets></workbook>`;

    const workbookRels =
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        normalized
            .map(
                (_, index) =>
                    `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`
            )
            .join("") +
        `<Relationship Id="rId${count + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
        "</Relationships>";

    const files = [
        { name: "[Content_Types].xml", data: Buffer.from(contentTypes, "utf8") },
        { name: "_rels/.rels", data: Buffer.from(rootRels, "utf8") },
        { name: "xl/workbook.xml", data: Buffer.from(workbook, "utf8") },
        { name: "xl/_rels/workbook.xml.rels", data: Buffer.from(workbookRels, "utf8") },
        { name: "xl/styles.xml", data: Buffer.from(STYLES_XML, "utf8") },
        ...normalized.map((sheet, index) => ({
            name: `xl/worksheets/sheet${index + 1}.xml`,
            data: Buffer.from(buildSheetXml(sheet), "utf8"),
        })),
    ];

    return createZip(files);
}

module.exports = { createXlsx, createZip };
