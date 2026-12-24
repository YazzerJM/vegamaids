import "server-only";
import { COMPANY } from "@/app/cotizador/catalog";
import { getAccessToken, MailNotConnectedError, outlookConfig } from "./outlook";

// Envío con Outlook.com por Microsoft Graph (OAuth2). Ver lib/email/outlook.ts.

export { MailNotConnectedError };

export function mailConfig() {
  const cfg = outlookConfig();
  return cfg ? { user: cfg.user } : null;
}

export async function sendMail(msg: {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: { filename: string; content: Buffer; contentType?: string }[];
}) {
  const cfg = mailConfig();
  if (!cfg) throw new MailNotConnectedError("MAIL_NOT_CONFIGURED");
  const token = await getAccessToken();

  const res = await fetch("https://graph.microsoft.com/v1.0/me/sendMail", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      message: {
        subject: msg.subject,
        body: { contentType: "HTML", content: msg.html },
        toRecipients: [{ emailAddress: { address: msg.to } }],
        replyTo: [{ emailAddress: { address: cfg.user, name: COMPANY.name } }],
        attachments: (msg.attachments ?? []).map((a) => ({
          "@odata.type": "#microsoft.graph.fileAttachment",
          name: a.filename,
          contentType: a.contentType ?? "application/octet-stream",
          contentBytes: a.content.toString("base64"),
        })),
      },
      saveToSentItems: true,
    }),
  });
  if (res.status === 401) throw new MailNotConnectedError("MAIL_TOKEN_EXPIRED");
  if (!res.ok) throw new Error(`Graph sendMail ${res.status}: ${await res.text().catch(() => "")}`);
}
