import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createToken } from "@/server/auth-tokens";
import { verifyEmailMail } from "@/server/email-templates";
import { ApiError, audit, clientIp, readJson, route } from "@/server/http";
import { queueMail } from "@/server/mail-queue";
import { appUrl, emailConfigured } from "@/server/mailer";
import { rateLimit } from "@/server/rate-limit";

const bodySchema = z.object({ email: z.string().trim().toLowerCase().email().max(254) });

/** Sends the verification link again. Always answers the same way. */
export const POST = route(async (req) => {
  const byIp = await rateLimit(`resend:ip:${clientIp(req)}`, 10, 60 * 60);
  if (!byIp.ok) {
    throw new ApiError(429, "Too many requests. Try again later.", { "Retry-After": String(byIp.retryAfterSeconds) });
  }
  const parsed = bodySchema.safeParse(await readJson(req, 2_000));
  if (!parsed.success) throw new ApiError(400, "Enter a valid email address.");
  const { email } = parsed.data;
  const accepted = NextResponse.json({ ok: true }, { status: 202 });
  if (!emailConfigured()) return accepted;

  const perEmail = await rateLimit(`resend:email:${email}`, 3, 60 * 60);
  if (!perEmail.ok) return accepted;

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (user && !user.emailVerifiedAt && user.passwordHash) {
    const raw = await createToken(user.id, "verify");
    queueMail(req, user.id, verifyEmailMail(email, user.name, `${appUrl()}/auth/verify#token=${raw}`));
    await audit("email.verify.resent", req, user.id);
  }
  return accepted;
});
