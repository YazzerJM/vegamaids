import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { COMPANY } from "@/app/cotizador/catalog";

// Envío con Gmail (SMTP + contraseña de aplicación). Ver GMAIL_* en .env.example.

let transporter: Transporter | null = null;

export function mailConfig() {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, ""); // Google la muestra con espacios
  return user && pass ? { user, pass } : null;
}

export async function sendMail(msg: {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: { filename: string; content: Buffer; contentType?: string }[];
}) {
  const cfg = mailConfig();
  if (!cfg) throw new Error("MAIL_NOT_CONFIGURED");
  transporter ??= nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: cfg.user, pass: cfg.pass },
  });
  return transporter.sendMail({
    from: { name: COMPANY.name, address: cfg.user },
    replyTo: cfg.user,
    ...msg,
  });
}
