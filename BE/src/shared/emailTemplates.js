/**
 * Bộ template email HTML dùng chung.
 *
 * Quy ước thiết kế:
 * - Bố cục table-based, style inline để hiển thị đồng nhất trên Gmail/Outlook.
 * - Tối giản, không icon/emoji trang trí; chỉ dùng chữ, màu và đường kẻ.
 * - Mọi dữ liệu động phải được escape trước khi truyền vào.
 */

const BRAND = {
    name: "VTicket",
    primary: "#2563EB",
    primaryDark: "#1D4ED8",
    ink: "#0F172A",
    body: "#334155",
    muted: "#64748B",
    border: "#E2E8F0",
    surface: "#F8FAFC",
};

const escapeHtml = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[char]);

const formatMoney = (amount) =>
    `${Number(amount || 0).toLocaleString("vi-VN")} VND`;

/**
 * Bọc nội dung trong khung email chuẩn: header thương hiệu + nội dung + footer.
 *
 * @param {Object} params
 * @param {string} params.title - Tiêu đề hiển thị trên đầu email.
 * @param {string} params.contentHtml - Nội dung (đã escape).
 * @param {string} [params.preheader] - Đoạn tóm tắt hiển thị ở hộp thư.
 * @param {string} [params.footerNote]
 * @returns {string}
 */
function renderEmailLayout({ title, contentHtml, preheader = "", footerNote = "" }) {
    return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#F1F5F9;font-family:'Segoe UI',Helvetica,Arial,sans-serif;color:${BRAND.ink};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F1F5F9;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid ${BRAND.border};border-radius:12px;overflow:hidden;">
          <tr>
            <td style="padding:24px 32px;border-bottom:1px solid ${BRAND.border};">
              <span style="font-size:20px;font-weight:700;letter-spacing:-0.3px;color:${BRAND.primary};">${BRAND.name}</span>
              <span style="font-size:13px;color:${BRAND.muted};">&nbsp;· Nền tảng vé điện tử</span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 20px;font-size:22px;line-height:1.35;font-weight:700;color:${BRAND.ink};">${escapeHtml(title)}</h1>
              ${contentHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px;background:${BRAND.surface};border-top:1px solid ${BRAND.border};">
              <p style="margin:0;font-size:12px;line-height:1.6;color:${BRAND.muted};">
                Email được gửi tự động từ ${BRAND.name}. Vui lòng không trả lời trực tiếp email này.
                ${footerNote ? `<br />${escapeHtml(footerNote)}` : ""}
              </p>
            </td>
          </tr>
        </table>
        <p style="margin:16px 0 0;font-size:11px;color:#94A3B8;">© ${new Date().getFullYear()} ${BRAND.name}</p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Nút hành động dạng link (dùng trong email).
 */
function renderButton({ href, label, variant = "primary" }) {
    const isPrimary = variant === "primary";
    const bg = isPrimary ? BRAND.primary : "#ffffff";
    const color = isPrimary ? "#ffffff" : BRAND.ink;
    const border = isPrimary ? BRAND.primary : BRAND.border;
    return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0;">
      <tr>
        <td style="border-radius:8px;background:${bg};border:1px solid ${border};">
          <a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:${color};text-decoration:none;">${escapeHtml(label)}</a>
        </td>
      </tr>
    </table>`;
}

/**
 * Một dòng thông tin dạng "nhãn - giá trị" trong bảng chi tiết.
 */
function renderInfoRow(label, value, { last = false } = {}) {
    return `<tr>
      <td style="padding:10px 0;${last ? "" : `border-bottom:1px solid ${BRAND.border};`}font-size:13px;color:${BRAND.muted};white-space:nowrap;vertical-align:top;">${escapeHtml(label)}</td>
      <td style="padding:10px 0 10px 16px;${last ? "" : `border-bottom:1px solid ${BRAND.border};`}font-size:13px;color:${BRAND.ink};font-weight:600;text-align:right;vertical-align:top;">${value}</td>
    </tr>`;
}

/**
 * Thẻ vé điện tử (e-ticket) trong email, phong cách boarding pass:
 * tên sự kiện nổi bật, ngày giờ, lưới thông tin, đường đứt cuống vé và QR.
 */
function renderTicketCard({
    eventName,
    ticketTypeName,
    ticketCode,
    sessionText,
    dateText = "",
    timeText = "",
    zoneName,
    seatLabel,
    qrCid,
    badge = "",
}) {
    const detailCell = (label, value, { mono = false, align = "left" } = {}) => `<td style="padding:10px 0 0;vertical-align:top;text-align:${align};">
        <div style="font-size:10px;letter-spacing:0.6px;text-transform:uppercase;color:#94A3B8;">${escapeHtml(label)}</div>
        <div style="margin-top:3px;font-size:13px;font-weight:600;line-height:1.4;color:${BRAND.ink};${mono ? "font-family:Consolas,Menlo,monospace;" : ""}">${value}</div>
      </td>`;

    const zoneSeat = [zoneName, seatLabel ? `Ghế ${seatLabel}` : ""]
        .filter(Boolean)
        .join(" · ");

    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;background:#ffffff;border:1px solid #E2E8F0;border-radius:12px;">
      <tr>
        <td style="padding:16px 18px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="vertical-align:top;">
                <div style="font-size:10px;letter-spacing:0.8px;text-transform:uppercase;color:#94A3B8;">Vé điện tử · VTicket${badge ? ` · ${escapeHtml(badge)}` : ""}</div>
                <div style="margin-top:4px;font-size:18px;line-height:1.3;font-weight:800;color:${BRAND.ink};">${escapeHtml(eventName)}</div>
                <div style="margin-top:4px;font-size:13px;line-height:1.5;color:${BRAND.body};">
                  ${dateText ? `<span style="font-weight:600;">${escapeHtml(dateText)}</span>` : ""}
                  ${timeText ? `${dateText ? " · " : ""}${escapeHtml(timeText)}` : ""}
                </div>
              </td>
              ${
                  qrCid
                      ? `<td width="128" align="right" style="vertical-align:top;padding-left:12px;">
                           <img src="cid:${escapeHtml(qrCid)}" alt="Mã QR vé" width="112" height="112" style="display:block;border:1px solid #E2E8F0;border-radius:8px;" />
                           <div style="margin-top:4px;font-size:10px;color:#94A3B8;text-align:center;">Quét khi check-in</div>
                         </td>`
                      : ""
              }
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:14px 18px 0;">
          <div style="border-top:1px dashed #CBD5E1;"></div>
        </td>
      </tr>
      <tr>
        <td style="padding:0 18px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              ${detailCell("Hạng vé", escapeHtml(ticketTypeName))}
              ${detailCell("Khu vực / Ghế", escapeHtml(zoneSeat || "Khu vực chung"))}
              ${detailCell("Mã vé", escapeHtml(ticketCode), { mono: true, align: "right" })}
            </tr>
          </table>
        </td>
      </tr>
    </table>`;
}

/**
 * Tiêu đề một khối trong email (nhãn tiếng Việt + phụ đề tiếng Anh).
 */
function renderSectionHeading(vi, en) {
    return `<div style="margin:0 0 10px;">
        <div style="font-size:14px;font-weight:700;color:${BRAND.ink};">${escapeHtml(vi)}</div>
        ${en ? `<div style="margin-top:1px;font-size:11px;color:#94A3B8;">${escapeHtml(en)}</div>` : ""}
      </div>`;
}

/**
 * Bảng thông tin dạng "nhãn - giá trị" có tiêu đề khối.
 */
function renderInfoTable({ headingVi, headingEn, rows = [], footerHtml = "" }) {
    const cells = rows
        .filter(Boolean)
        .map(([label, value, options = {}]) => `<tr>
            <td style="padding:8px 0;font-size:12px;color:${BRAND.muted};vertical-align:top;width:42%;">${escapeHtml(label)}</td>
            <td style="padding:8px 0 8px 12px;font-size:13px;line-height:1.5;color:${BRAND.ink};font-weight:600;text-align:right;vertical-align:top;${options.mono ? "font-family:Consolas,Menlo,monospace;" : ""}${options.tone ? `color:${options.tone};` : ""}">${value}</td>
          </tr>`)
        .join("");

    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;background:#ffffff;border:1px solid #E2E8F0;border-radius:12px;">
      <tr>
        <td style="padding:16px 18px;">
          ${renderSectionHeading(headingVi, headingEn)}
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${cells}</table>
          ${footerHtml}
        </td>
      </tr>
    </table>`;
}

module.exports = {
    BRAND,
    escapeHtml,
    formatMoney,
    renderEmailLayout,
    renderButton,
    renderInfoRow,
    renderTicketCard,
    renderSectionHeading,
    renderInfoTable,
};
