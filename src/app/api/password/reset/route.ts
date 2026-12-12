import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { consumeToken, peekToken, revokeTokens } from "@/server/auth-tokens";
import { hashPassword } from "@/server/crypto";
import { passwordChangedMail } from "@/server/email-templates";
import { ApiError, audit, clientIp, readJson, route } from "@/server/http";
import { queueMail } from "@/server/mail-queue";
import { passwordProblem } from "@/server/password-policy";
import { rateLimit } from "@/server/rate-limit";

const bodySchema = z.object({ token: z.string().min(20).max(100), password: z.string().max(128) });
const INVALID = "This link is invalid or has expired. Request a new one.";

/** Sets a new password from the emailed link. Signs every device out. */
export const POST = route(async (req) => {
  const limit = await rateLimit(`reset:ip:${clientIp(req)}`, 20, 15 * 60);
  if (!limit.ok) {
    throw new ApiError(429, "Too many attempts. Try again in a few minutes.", {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }
  const parsed = bodySchema.safeParse(await readJson(req, 4_000));
  if (!parsed.success) throw new ApiError(400, INVALID);
  const { token, password } = parsed.data;

  // Check the link and the password before using the link up, so a typo or a weak
  // password doesn't burn it.
  const userId = await peekToken(token, "reset");
  if (!userId) throw new ApiError(400, INVALID);
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) throw new ApiError(400, INVALID);
  const problem = passwordProblem(password, user.email);
  if (problem) throw new ApiError(400, problem);

  const passwordHash = await hashPassword(password);
  if (!(await consumeToken(token, "reset"))) throw new ApiError(400, INVALID);

  await db
    .update(users)
    .set({
      passwordHash,
      tokenVersion: user.tokenVersion + 1, // signs out every existing session
      failedLogins: 0,
      lockedUntil: null,
      // Receiving the link proves the owner controls this address.
      emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));
  await revokeTokens(user.id);
  await audit("password.reset.done", req, user.id);
  queueMail(req, user.id, passwordChangedMail(user.email, user.name));
  return NextResponse.json({ ok: true });
});
