import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createToken } from "@/server/auth-tokens";
import { hashPassword } from "@/server/crypto";
import { alreadyRegisteredMail, verifyEmailMail } from "@/server/email-templates";
import { ApiError, audit, clientIp, readJson, route } from "@/server/http";
import { queueMail } from "@/server/mail-queue";
import { appUrl, emailConfigured } from "@/server/mailer";
import { passwordProblem } from "@/server/password-policy";
import { rateLimit } from "@/server/rate-limit";

const bodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().max(128),
});

/**
 * Starts sign-up. The answer is identical whether the address is new, half-registered
 * or already has an account, so this endpoint can't be used to find out who is
 * registered. The real outcome goes to the address owner by email.
 */
export const POST = route(async (req) => {
  const limit = await rateLimit(`register:ip:${clientIp(req)}`, 10, 60 * 60);
  if (!limit.ok) {
    throw new ApiError(429, "Too many sign-up attempts. Try again later.", {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }
  const parsed = bodySchema.safeParse(await readJson(req, 10_000));
  if (!parsed.success) throw new ApiError(400, "Enter a name, a valid email and a password.");
  const { name, email, password } = parsed.data;
  const problem = passwordProblem(password, email);
  if (problem) throw new ApiError(400, problem);
  if (!emailConfigured()) {
    throw new ApiError(503, "Sign-up is unavailable because this server can't send email yet.");
  }

  // Cap emails per address so sign-up can't be used to flood someone's inbox.
  const perEmail = await rateLimit(`register:email:${email}`, 3, 60 * 60);
  const passwordHash = await hashPassword(password); // same work on every path
  const accepted = NextResponse.json({ ok: true, pending: true }, { status: 202 });
  if (!perEmail.ok) return accepted;

  const inserted = await db
    .insert(users)
    .values({ email, name, passwordHash })
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id });

  if (inserted.length > 0) {
    const raw = await createToken(inserted[0].id, "verify");
    queueMail(req, inserted[0].id, verifyEmailMail(email, name, `${appUrl()}/auth/verify#token=${raw}`));
    await audit("register.pending", req, inserted[0].id);
    return accepted;
  }

  const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing && !existing.emailVerifiedAt) {
    // Someone started sign-up and never confirmed. The latest attempt wins: replace
    // the stored password so an earlier, unconfirmed attempt can't keep a way in.
    await db
      .update(users)
      .set({ name, passwordHash, updatedAt: new Date() })
      .where(eq(users.id, existing.id));
    const raw = await createToken(existing.id, "verify");
    queueMail(req, existing.id, verifyEmailMail(email, name, `${appUrl()}/auth/verify#token=${raw}`));
    await audit("register.pending.retry", req, existing.id);
  } else if (existing) {
    queueMail(req, existing.id, alreadyRegisteredMail(email, existing.name, `${appUrl()}/auth`));
    await audit("register.duplicate", req, existing.id);
  }
  return accepted;
});
