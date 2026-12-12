import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { consumeToken } from "@/server/auth-tokens";
import { ApiError, audit, clientIp, readJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";

const bodySchema = z.object({ token: z.string().min(20).max(100) });

/** Confirms an email address from the link in the verification email. */
export const POST = route(async (req) => {
  const limit = await rateLimit(`verify:ip:${clientIp(req)}`, 30, 15 * 60);
  if (!limit.ok) {
    throw new ApiError(429, "Too many attempts. Try again in a few minutes.", {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }
  const parsed = bodySchema.safeParse(await readJson(req, 2_000));
  const userId = parsed.success ? await consumeToken(parsed.data.token, "verify") : null;
  if (!userId) throw new ApiError(400, "This link is invalid or has expired. Request a new one.");
  await db
    .update(users)
    .set({ emailVerifiedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(users.id, userId), isNull(users.emailVerifiedAt)));
  await audit("email.verified", req, userId);
  return NextResponse.json({ ok: true });
});
