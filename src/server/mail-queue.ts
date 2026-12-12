import { after } from "next/server";
import { audit } from "@/server/http";
import { sendMail, type Mail } from "@/server/mailer";

/**
 * Sends after the response has gone out. That keeps response time the same whether or
 * not an email is actually sent, so timing can't reveal whether an address has an
 * account. Failures are logged and audited, never shown to the caller.
 */
export function queueMail(req: Request, userId: string | null, mail: Mail): void {
  after(async () => {
    try {
      await sendMail(mail);
    } catch (err) {
      console.error("Email send failed:", err instanceof Error ? err.message : "unknown error");
      await audit("email.failed", req, userId).catch(() => undefined);
    }
  });
}
