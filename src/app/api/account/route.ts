import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { verifyPassword } from "@/server/crypto";
import { ApiError, audit, readJson, requireUser, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";

const body = z.object({ confirmEmail: z.string().max(254), password: z.string().max(128).optional() });

/** Permanently delete the account and all of its data. */
export const DELETE = route(async (req) => {
  const user = await requireUser();
  const limit = await rateLimit(`delete:user:${user.id}`, 5, 15 * 60);
  if (!limit.ok) throw new ApiError(429, "Too many attempts. Try again later.");
  const parsed = body.safeParse(await readJson(req, 10_000));
  if (!parsed.success) throw new ApiError(400, "Invalid request.");
  if (parsed.data.confirmEmail.trim().toLowerCase() !== user.email) {
    throw new ApiError(400, "Type your account email to confirm.");
  }
  const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  if (row?.passwordHash && !(await verifyPassword(parsed.data.password ?? "", row.passwordHash))) {
    throw new ApiError(403, "Your password is incorrect.");
  }
  await audit("account.deleted", req, null);
  await db.delete(users).where(eq(users.id, user.id)); // user_data cascades
  return NextResponse.json({ ok: true });
});
