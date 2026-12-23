import "server-only";
import { COMPANY, usd } from "@/app/cotizador/catalog";
import type { Estimate } from "./estimate";

// Correo en inglés que acompaña al PDF. HTML con tablas y estilos en línea
// (lo que Gmail, Outlook y Apple Mail interpretan de forma consistente).

const BRAND = "#d063ab";
const BRAND_DARK = "#a83d86";
const BRAND_50 = "#fbeaf5";
const BG = "#fbf3f8";
const TEXT = "#27272a";
const MUTED = "#71717a";

export function escapeHtml(v: string) {
  return v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const nl2br = (v: string) => escapeHtml(v).replace(/\r?\n/g, "<br>");

export function buildEstimateEmail(e: Estimate, opts: { message?: string; from: string }) {
  const firstName = e.client.name.trim().split(/\s+/)[0] ?? "";
  const greeting = firstName ? `Hi ${firstName},` : "Hello,";
  const message = opts.message?.trim() ?? "";
  const subject = `Your Cleaning Estimate from ${COMPANY.name} – #${e.number}`;

  const details: [string, string][] = [
    ["Estimate no.", e.number],
    ["Service", e.serviceName],
    ["Frequency", e.frequencyName],
    ...(e.serviceDate ? ([["Service date", e.serviceDate]] as [string, string][]) : []),
    ["Valid until", e.validUntil],
  ];

  const detailRows = details
    .map(
      ([k, v]) => `
              <tr>
                <td style="padding:6px 0;font-size:14px;color:${MUTED};">${k}</td>
                <td style="padding:6px 0;font-size:14px;color:${TEXT};font-weight:600;text-align:right;">${escapeHtml(v)}</td>
              </tr>`,
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${BG};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:${TEXT};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">Your personalized cleaning estimate (${usd(e.totals.total)}) is attached. We'd love to make your space shine!</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BG};">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 12px rgba(168,61,134,0.08);">

          <!-- Encabezado -->
          <tr>
            <td style="background:${BRAND};padding:32px 40px;text-align:center;">
              <div style="font-family:'Great Vibes','Brush Script MT',cursive;font-size:44px;line-height:1.1;color:#ffffff;">Vega Maids</div>
              <div style="margin-top:6px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#ffffff;opacity:0.9;">${COMPANY.tagline}</div>
            </td>
          </tr>

          <!-- Mensaje -->
          <tr>
            <td style="padding:36px 40px 8px;">
              <p style="margin:0 0 16px;font-size:18px;font-weight:600;color:${TEXT};">${escapeHtml(greeting)}</p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:${TEXT};">
                Thank you for reaching out to <strong>${COMPANY.name}</strong>! It was a pleasure learning about your cleaning needs.
                Please find your personalized estimate attached to this email as a PDF.
              </p>
              ${
                message
                  ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;">
                <tr>
                  <td style="border-left:4px solid ${BRAND};background:${BRAND_50};padding:14px 18px;border-radius:0 8px 8px 0;font-size:15px;line-height:1.6;color:${TEXT};">${nl2br(message)}</td>
                </tr>
              </table>`
                  : ""
              }
            </td>
          </tr>

          <!-- Resumen -->
          <tr>
            <td style="padding:8px 40px 8px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND_50};border-radius:12px;">
                <tr>
                  <td style="padding:20px 24px 8px;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:${BRAND_DARK};">Estimate summary</td>
                </tr>
                <tr>
                  <td style="padding:0 24px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${detailRows}
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding:8px 24px 20px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #e7a6d1;">
                      <tr>
                        <td style="padding-top:14px;font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:${BRAND_DARK};">Total</td>
                        <td style="padding-top:14px;font-size:28px;font-weight:800;color:${BRAND};text-align:right;">${usd(e.totals.total)}<span style="font-size:12px;font-weight:600;color:${MUTED};"> USD</span></td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Siguientes pasos -->
          <tr>
            <td style="padding:24px 40px 8px;">
              <p style="margin:0 0 12px;font-size:16px;font-weight:700;color:${TEXT};">Ready to get started?</p>
              <p style="margin:0 0 20px;font-size:15px;line-height:1.65;color:${TEXT};">
                Simply reply to this email or give us a call to confirm your appointment. If you have any questions
                or would like to adjust the services included, we're happy to help.
              </p>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="border-radius:999px;background:${BRAND};">
                    <a href="mailto:${opts.from}?subject=${encodeURIComponent(`Re: Estimate #${e.number}`)}" style="display:inline-block;padding:13px 28px;font-size:14px;font-weight:700;letter-spacing:0.5px;color:#ffffff;text-decoration:none;border-radius:999px;">Confirm my appointment</a>
                  </td>
                  <td style="padding-left:16px;font-size:14px;color:${MUTED};">
                    or call <a href="tel:${COMPANY.phone.replace(/[^\d+]/g, "")}" style="color:${BRAND_DARK};font-weight:600;text-decoration:none;">${COMPANY.phone}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Firma -->
          <tr>
            <td style="padding:28px 40px 36px;">
              <p style="margin:0;font-size:15px;line-height:1.6;color:${TEXT};">
                Warm regards,<br>
                <strong>The ${COMPANY.name} Team</strong><br>
                <span style="font-size:13px;color:${MUTED};">${COMPANY.subtitle} · ${COMPANY.city}</span>
              </p>
            </td>
          </tr>

          <!-- Pie -->
          <tr>
            <td style="background:#faf7f9;border-top:1px solid #f1e4ec;padding:20px 40px;font-size:12px;line-height:1.6;color:${MUTED};text-align:center;">
              <strong style="color:${BRAND_DARK};">${COMPANY.name}</strong> · ${COMPANY.phone} · <a href="mailto:${opts.from}" style="color:${MUTED};">${opts.from}</a><br>
              Proudly serving ${COMPANY.area}.<br>
              <span style="font-size:11px;">This estimate is valid until ${escapeHtml(e.validUntil)}. Final price may vary based on the actual condition of the property at the time of service.</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    greeting,
    "",
    `Thank you for reaching out to ${COMPANY.name}! It was a pleasure learning about your cleaning needs. Please find your personalized estimate attached to this email as a PDF.`,
    ...(message ? ["", message] : []),
    "",
    "ESTIMATE SUMMARY",
    ...details.map(([k, v]) => `${k}: ${v}`),
    `Total: ${usd(e.totals.total)} USD`,
    "",
    `Ready to get started? Simply reply to this email or call us at ${COMPANY.phone} to confirm your appointment.`,
    "",
    "Warm regards,",
    `The ${COMPANY.name} Team`,
    `${COMPANY.phone} · ${opts.from}`,
    `Proudly serving ${COMPANY.area}.`,
    "",
    "Final price may vary based on the actual condition of the property at the time of service.",
  ].join("\n");

  return { subject, html, text };
}
