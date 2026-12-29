/**
 * Xuất báo cáo doanh thu ra file (Excel .xlsx hoặc CSV).
 */

const { BadRequestException } = require("../../exceptions");
const { createXlsx } = require("../../utils/xlsx");

const EXPORT_FORMATS = ["xlsx", "csv"];

const num = (value) => Number(value) || 0;

function buildRevenueTables(report, { isAdmin = false } = {}) {
    const summary = report.summary || {};
    const reconciliation = report.reconciliation || {};
    const range = report.dateRange || {};

    const tables = [
        {
            name: "Tổng quan",
            columns: ["Chỉ tiêu", "Giá trị"],
            rows: [
                ["Từ ngày", range.startDate || ""],
                ["Đến ngày", range.endDate || ""],
                ["Doanh thu gộp", num(summary.grossRevenue)],
                ["Hoàn trả", num(summary.refundedRevenue)],
                ["Doanh thu thuần", num(summary.netRevenue)],
                ["Phí sàn vé gốc (ORDER)", num(summary.orderPlatformFee)],
                ["Phí sàn bán lại (RESALE_ORDER)", num(summary.resalePlatformFee)],
                ["Tổng doanh thu sàn", num(summary.totalPlatformFee)],
                ["Ban tổ chức đã ghi có ví", num(summary.organizerRevenue)],
                ["Người bán resale đã nhận", num(summary.resaleSellerCredited)],
                ["Đơn đã thanh toán", num(summary.paidOrders)],
                ["Vé đã bán", num(summary.ticketsSold)],
                ["Giá trị giao dịch resale", num(summary.resaleVolume)],
                ["Số giao dịch resale", num(summary.resaleTransactions)],
                ["Resale đã hoàn tiền", num(summary.resaleRefunded)],
                ["Đơn hoàn tiền chưa trừ ví", num(reconciliation.ordersMissingReversal)],
            ],
        },
        {
            name: "Theo sự kiện",
            columns: [
                "Sự kiện",
                "Mã sự kiện",
                "Vé đã bán",
                "Doanh thu gộp",
                "Hoàn trả",
                "Doanh thu thuần",
                "Phí sàn",
                "BTC nhận",
            ],
            rows: (report.byEvent || []).map((row) => [
                row.eventName || "",
                row.eventId || "",
                num(row.ticketsSold),
                num(row.grossRevenue),
                num(row.refundedRevenue),
                num(row.netRevenue),
                num(row.platformFee),
                num(row.organizerRevenue),
            ]),
        },
        {
            name: "Theo ngày",
            columns: ["Ngày", "Doanh thu", "Số đơn"],
            rows: (report.revenueByDay || []).map((row) => [
                row.date,
                num(row.revenue),
                num(row.orders),
            ]),
        },
        {
            name: "Theo hạng vé",
            columns: ["Hạng vé", "Sự kiện", "Đã bán", "Sức chứa", "Doanh thu"],
            rows: (report.revenueByTicketType || []).map((row) => [
                row.name || "",
                row.eventName || "",
                num(row.soldQuantity),
                num(row.capacity),
                num(row.revenue),
            ]),
        },
    ];

    if (isAdmin && Array.isArray(report.byOrganizer)) {
        tables.push({
            name: "Theo ban tổ chức",
            columns: [
                "Ban tổ chức",
                "Email",
                "Sự kiện",
                "Vé đã bán",
                "Doanh thu gộp",
                "Hoàn trả",
                "Doanh thu thuần",
                "Phí sàn",
                "BTC nhận",
            ],
            rows: report.byOrganizer.map((row) => [
                row.organizerName || "",
                row.email || "",
                num(row.events),
                num(row.ticketsSold),
                num(row.grossRevenue),
                num(row.refundedRevenue),
                num(row.netRevenue),
                num(row.platformFee),
                num(row.organizerRevenue),
            ]),
        });
    }

    return tables;
}

const csvCell = (value) => {
    const text = value === null || value === undefined ? "" : String(value);
    return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** CSV dùng dấu ';'*/
function toCsv(tables) {
    const blocks = tables.map((table) => {
        const lines = [table.columns, ...table.rows].map((row) => row.map(csvCell).join(";"));
        return [`# ${table.name}`, ...lines].join("\r\n");
    });
    // BOM để Excel nhận đúng UTF-8 (tiếng Việt có dấu).
    return `\uFEFF${blocks.join("\r\n\r\n")}\r\n`;
}

/**
 * Gửi file báo cáo về client.
 * @param {import("express").Response} res
 * @param {{ baseName: string, tables: Array, format?: string }} options
 */
function sendReport(res, { baseName, tables, format }) {
    const normalized = String(format || "xlsx").toLowerCase();
    if (!EXPORT_FORMATS.includes(normalized)) {
        throw new BadRequestException("Định dạng file không hỗ trợ (chỉ nhận xlsx hoặc csv)");
    }

    const isCsv = normalized === "csv";
    const payload = isCsv ? Buffer.from(toCsv(tables), "utf8") : createXlsx(tables);
    const filename = `${baseName}.${normalized}`;

    res.setHeader(
        "Content-Type",
        isCsv
            ? "text/csv; charset=utf-8"
            : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", payload.length);
    return res.status(200).send(payload);
}

module.exports = { buildRevenueTables, toCsv, sendReport, EXPORT_FORMATS };
