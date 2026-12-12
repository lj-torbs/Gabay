import nodemailer, { type Transporter } from "nodemailer";

/**
 * Outgoing mail over SMTP. Works with any provider that offers SMTP (Resend, SES,
 * SendGrid, Postmark, a company mail server). Configure with:
 *   SMTP_URL    e.g. smtps://user:password@smtp.example.com:465
 *   EMAIL_FROM  e.g. "Gabay <no-reply@yourdomain.com>"
 * Locally, docker compose runs Mailpit; see BACKEND.md.
 */
let transport: Transporter | null = null;

export function emailConfigured(): boolean {
  return Boolean(process.env.SMTP_URL && process.env.EMAIL_FROM);
}

/** Public base URL for links in emails. Never derived from request headers. */
export function appUrl(): string {
  const url = process.env.AUTH_URL ?? (process.env.NODE_ENV === "production" ? "" : "http://localhost:3000");
  if (!url) throw new Error("AUTH_URL must be set in production to build email links.");
  return url.replace(/\/+$/, "");
}

export type Mail = { to: string; subject: string; text: string; html: string };

export async function sendMail(mail: Mail): Promise<void> {
  if (!emailConfigured()) throw new Error("Email is not configured (SMTP_URL / EMAIL_FROM).");
  transport ??= nodemailer.createTransport(process.env.SMTP_URL!, {
    // Fail fast instead of tying up a request worker on a dead mail server.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  await transport.sendMail({ from: process.env.EMAIL_FROM, ...mail });
}
