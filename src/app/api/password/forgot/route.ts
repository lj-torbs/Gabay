import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createToken } from "@/server/auth-tokens";
import { resetPasswordMail } from "@/server/email-templates";
import { ApiError, audit, clientIp, readJson, route } from "@/server/http";
import { queueMail } from "@/server/mail-queue";
import { appUrl, emailConfigured } from "@/server/mailer";
import { rateLimit } from "@/server/rate-limit";

const bodySchema = z.object({ email: z.string().trim().toLowerCase().email().max(254) });

/** Emails a reset link if the address has an account. Always answers the same way. */
export const POST = route(async (req) => {
  const byIp = await rateLimit(`forgot:ip:${clientIp(req)}`, 10, 60 * 60);
  if (!byIp.ok) {
    throw new ApiError(429, "Too many requests. Try again later.", { "Retry-After": String(byIp.retryAfterSeconds) });
  }
  const parsed = bodySchema.safeParse(await readJson(req, 2_000));
  if (!parsed.success) throw new ApiError(400, "Enter a valid email address.");
  const { email } = parsed.data;
  if (!emailConfigured()) {
    throw new ApiError(503, "Password reset is unavailable because this server can't send email yet.");
  }
  const accepted = NextResponse.json({ ok: true }, { status: 202 });

  const perEmail = await rateLimit(`forgot:email:${email}`, 3, 60 * 60);
  if (!perEmail.ok) return accepted;

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (user) {
    const raw = await createToken(user.id, "reset");
    queueMail(req, user.id, resetPasswordMail(email, user.name, `${appUrl()}/auth/reset#token=${raw}`));
    await audit("password.reset.requested", req, user.id);
  } else {
    await audit("password.reset.unknown", req);
  }
  return accepted;
});
