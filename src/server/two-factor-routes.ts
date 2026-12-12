import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { verifyPassword } from "@/server/crypto";
import { ApiError, requireUser } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";

/**
 * Shared guard for the 2FA management endpoints: a signed-in password account that
 * re-proves its password. Re-checking means a hijacked session can't quietly take over
 * or remove the second factor.
 */
export async function requirePasswordUser(password: unknown) {
  const user = await requireUser();
  const limit = await rateLimit(`2fa:user:${user.id}`, 10, 15 * 60);
  if (!limit.ok) {
    throw new ApiError(429, "Too many attempts. Try again in a few minutes.", {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }
  const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  if (!row?.passwordHash) {
    throw new ApiError(400, "Set a password first. Two-factor protects password sign-in.");
  }
  if (typeof password !== "string" || !(await verifyPassword(password, row.passwordHash))) {
    throw new ApiError(403, "Your password is incorrect.");
  }
  return row;
}
