import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/server/crypto";
import { passwordChangedMail } from "@/server/email-templates";
import { queueMail } from "@/server/mail-queue";
import { emailConfigured } from "@/server/mailer";
import { ApiError, audit, readJson, requireUser, route } from "@/server/http";
import { passwordProblem } from "@/server/password-policy";
import { rateLimit } from "@/server/rate-limit";

const body = z.object({ currentPassword: z.string().max(128).optional(), newPassword: z.string().max(128) });

/** Set or change the password. Ends every session, including this one. */
export const POST = route(async (req) => {
  const user = await requireUser();
  const limit = await rateLimit(`password:user:${user.id}`, 5, 15 * 60);
  if (!limit.ok) throw new ApiError(429, "Too many attempts. Try again later.");

  const parsed = body.safeParse(await readJson(req, 10_000));
  if (!parsed.success) throw new ApiError(400, "Invalid request.");
  const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  if (!row) throw new ApiError(401, "Please sign in.");

  if (row.passwordHash) {
    const current = parsed.data.currentPassword ?? "";
    if (!(await verifyPassword(current, row.passwordHash))) {
      await audit("password.change.badcurrent", req, user.id);
      throw new ApiError(403, "Your current password is incorrect.");
    }
  }
  const problem = passwordProblem(parsed.data.newPassword, row.email);
  if (problem) throw new ApiError(400, problem);

  await db
    .update(users)
    .set({
      passwordHash: await hashPassword(parsed.data.newPassword),
      tokenVersion: row.tokenVersion + 1,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));
  await audit("password.changed", req, user.id);
  if (emailConfigured()) queueMail(req, user.id, passwordChangedMail(row.email, row.name));
  return NextResponse.json({ ok: true });
});
