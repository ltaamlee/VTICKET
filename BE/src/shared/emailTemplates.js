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

const { formatVND } = require("../utils/money");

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

function renderInfoRow(label, value, { last = false } = {}) {
    return `<tr>
      <td style="padding:10px 0;${last ? "" : `border-bottom:1px solid ${BRAND.border};`}font-size:13px;color:${BRAND.muted};white-space:nowrap;vertical-align:top;">${escapeHtml(label)}</td>
      <td style="padding:10px 0 10px 16px;${last ? "" : `border-bottom:1px solid ${BRAND.border};`}font-size:13px;color:${BRAND.ink};font-weight:600;text-align:right;vertical-align:top;">${value}</td>
    </tr>`;
}

function renderTicketCard({
    eventName,
    ticketTypeName,
    ticketCode,
    dateText = "",
    timeText = "",
    zoneName,
    seatLabel,
    locationName = "",
    onlineMeetingUrl = "",
    imageUrl = "",
    qrCid,
    badge = "",
}) {
    const ink = "#FAFAFA";
    const muted = "#A1A1AA";
    const labelColor = "#D4D4D8";
    const surface = "#18181B";
    const divider = "#3F3F46";

    const metaCell = (label, value, { first = false } = {}) => `<td style="padding:0 ${first ? "0" : "14px"};${first ? "" : `border-left:1px solid ${divider};`}vertical-align:top;">
        <div style="font-size:11px;font-weight:600;letter-spacing:0.4px;text-transform:uppercase;color:${labelColor};">${escapeHtml(label)}</div>
        <div style="margin-top:5px;font-size:14px;font-weight:600;line-height:1.4;color:${ink};">${escapeHtml(value || "—")}</div>
      </td>`;

    const seatMeta = seatLabel
        ? metaCell("Ghế", seatLabel)
        : metaCell("Khu vực", zoneName || "Khu vực chung");

    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 14px;background:${surface};border-radius:10px;overflow:hidden;">
      ${
          imageUrl
              ? `<tr>
                   <td style="padding:0;line-height:0;">
                     <img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(eventName)}" width="536" style="display:block;width:100%;max-width:536px;height:auto;" />
                   </td>
                 </tr>`
              : ""
      }
      <tr>
        <td style="padding:22px 22px 20px;">
          <div style="font-size:10px;font-weight:600;letter-spacing:0.8px;text-transform:uppercase;color:${muted};">
            Vé điện tử · VTicket${badge ? ` · ${escapeHtml(badge)}` : ""}
          </div>
          <div style="margin-top:6px;font-size:18px;line-height:1.35;font-weight:700;color:${ink};">${escapeHtml(eventName)}</div>
          <div style="margin-top:3px;font-size:13px;line-height:1.5;color:${labelColor};">${escapeHtml(ticketTypeName)}</div>

          ${
              locationName
                  ? `<div style="margin-top:16px;">
                       <div style="font-size:14px;font-weight:600;color:#F4F4F5;">${escapeHtml(locationName)}</div>
                       <div style="margin-top:2px;font-size:12px;color:${muted};">Địa điểm tổ chức</div>
                     </div>`
                  : ""
          }
          ${
              onlineMeetingUrl
                  ? `<div style="margin-top:14px;border:1px solid #2563EB;border-radius:8px;padding:12px 14px;background:#1E3A8A;">
                       <div style="font-size:11px;font-weight:700;letter-spacing:0.4px;text-transform:uppercase;color:#BFDBFE;">Tham gia sự kiện trực tuyến</div>
                       <a href="${escapeHtml(onlineMeetingUrl)}" style="display:inline-block;margin-top:4px;font-size:13px;font-weight:700;color:#FFFFFF;word-break:break-all;">${escapeHtml(onlineMeetingUrl)}</a>
                       <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:10px;">
                         <tr>
                           <td style="border-radius:8px;background:#2563EB;border:1px solid #2563EB;">
                             <a href="${escapeHtml(onlineMeetingUrl)}" style="display:inline-block;padding:9px 16px;font-size:13px;font-weight:700;color:#FFFFFF;text-decoration:none;">Tham gia sự kiện ngay</a>
                           </td>
                         </tr>
                       </table>
                     </div>`
                  : ""
          }

          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px;padding-top:16px;border-top:1px solid ${divider};">
            <tr>
              ${metaCell("Ngày", dateText, { first: true })}
              ${metaCell("Giờ", timeText)}
              ${seatMeta}
            </tr>
          </table>
        </td>
      </tr>
      ${
          qrCid
              ? `<tr>
                   <td style="padding:0 22px 22px;">
                     <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding-top:16px;border-top:1px solid ${divider};">
                       <tr>
                         <td style="vertical-align:middle;">
                           <div style="font-size:11px;font-weight:600;letter-spacing:0.4px;text-transform:uppercase;color:${labelColor};">Mã vé</div>
                           <div style="margin-top:4px;font-size:13px;font-weight:600;color:${ink};font-family:Consolas,Menlo,monospace;">${escapeHtml(ticketCode)}</div>
                           <div style="margin-top:10px;font-size:11px;line-height:1.5;color:${muted};">Xuất trình mã QR này tại cổng soát vé.</div>
                         </td>
                         <td width="150" align="right" style="vertical-align:middle;">
                           <table role="presentation" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;">
                             <tr>
                               <td style="padding:10px;line-height:0;">
                                 <img src="cid:${escapeHtml(qrCid)}" alt="Mã QR vé" width="120" height="120" style="display:block;" />
                               </td>
                             </tr>
                           </table>
                         </td>
                       </tr>
                     </table>
                   </td>
                 </tr>`
              : ""
      }
    </table>`;
}

/**
 * Tiêu đề email.
 */
function renderSectionHeading(text) {
    return `<div style="margin:0 0 10px;font-size:12px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;color:${BRAND.muted};">${escapeHtml(text)}</div>`;
}

/**
 * Bảng thông tin dạng "nhãn - giá trị" có tiêu đề khối.
 */
function renderInfoTable({ heading, rows = [], footerHtml = "" }) {
    const cells = rows
        .filter(Boolean)
        .map(([label, value, options = {}]) => `<tr>
            <td style="padding:8px 0;font-size:12px;color:${BRAND.muted};vertical-align:top;width:42%;">${escapeHtml(label)}</td>
            <td style="padding:8px 0 8px 12px;font-size:13px;line-height:1.5;color:${BRAND.ink};font-weight:600;text-align:right;vertical-align:top;${options.mono ? "font-family:Consolas,Menlo,monospace;" : ""}${options.tone ? `color:${options.tone};` : ""}">${value}</td>
          </tr>`)
        .join("");

    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;background:#ffffff;border:1px solid ${BRAND.border};border-radius:8px;">
      <tr>
        <td style="padding:16px 18px;">
          ${heading ? renderSectionHeading(heading) : ""}
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${cells}</table>
          ${footerHtml}
        </td>
      </tr>
    </table>`;
}

module.exports = {
    BRAND,
    escapeHtml,
    formatVND,
    renderEmailLayout,
    renderButton,
    renderInfoRow,
    renderTicketCard,
    renderSectionHeading,
    renderInfoTable,
};
