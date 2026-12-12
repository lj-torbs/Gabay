import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { backupCodes, users } from "@/db/schema";
import { twoFactorChangedMail } from "@/server/email-templates";
import { ApiError, audit, readJson, route } from "@/server/http";
import { queueMail } from "@/server/mail-queue";
import { emailConfigured } from "@/server/mailer";
import { consumeSecondFactor } from "@/server/two-factor";
import { requirePasswordUser } from "@/server/two-factor-routes";

const body = z.object({ password: z.string().max(128), code: z.string().trim().max(40) });

/** Turns 2FA off. Needs the password and a current code (or a backup code). */
export const POST = route(async (req) => {
  const parsed = body.safeParse(await readJson(req, 2_000));
  if (!parsed.success) throw new ApiError(400, "Enter your password and a code.");
  const row = await requirePasswordUser(parsed.data.password);
  if (!row.totpEnabledAt) throw new ApiError(400, "Two-factor is not turned on.");
  if (!(await consumeSecondFactor(row, parsed.data.code))) {
    await audit("2fa.disable.badcode", req, row.id);
    throw new ApiError(403, "That code didn't work. If you just used one, wait for the next code.");
  }

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({
        totpSecret: null,
        totpEnabledAt: null,
        totpLastStep: null,
        tokenVersion: row.tokenVersion + 1, // end every session
        updatedAt: new Date(),
      })
      .where(eq(users.id, row.id));
    await tx.delete(backupCodes).where(eq(backupCodes.userId, row.id));
  });
  await audit("2fa.disabled", req, row.id);
  if (emailConfigured()) queueMail(req, row.id, twoFactorChangedMail(row.email, row.name, false));
  return NextResponse.json({ ok: true });
});
