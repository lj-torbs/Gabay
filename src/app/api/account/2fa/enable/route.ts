import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { decryptJson } from "@/server/crypto";
import { twoFactorChangedMail } from "@/server/email-templates";
import { ApiError, audit, readJson, requireUser, route } from "@/server/http";
import { queueMail } from "@/server/mail-queue";
import { emailConfigured } from "@/server/mailer";
import { rateLimit } from "@/server/rate-limit";
import { verifyTotp } from "@/server/totp";
import { generateBackupCodes, totpAad } from "@/server/two-factor";

const body = z.object({ code: z.string().trim().max(12) });

/** Confirms the first code from the authenticator app, turns 2FA on, returns backup codes once. */
export const POST = route(async (req) => {
  const user = await requireUser();
  const limit = await rateLimit(`2fa:user:${user.id}`, 10, 15 * 60);
  if (!limit.ok) throw new ApiError(429, "Too many attempts. Try again in a few minutes.");
  const parsed = body.safeParse(await readJson(req, 2_000));
  if (!parsed.success) throw new ApiError(400, "Enter the 6-digit code.");

  const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  if (!row?.totpSecret) throw new ApiError(400, "Start setup first.");
  if (row.totpEnabledAt) throw new ApiError(409, "Two-factor is already turned on.");

  const secret = decryptJson<string>(row.totpSecret, totpAad(row.id));
  const step = verifyTotp(secret, parsed.data.code.replace(/\s/g, ""), null);
  if (step === null) throw new ApiError(400, "That code didn't match. Check the code in your app and try again.");

  await db
    .update(users)
    .set({ totpEnabledAt: new Date(), totpLastStep: step, updatedAt: new Date() })
    .where(eq(users.id, row.id));
  const codes = await generateBackupCodes(row.id);
  await audit("2fa.enabled", req, row.id);
  if (emailConfigured()) queueMail(req, row.id, twoFactorChangedMail(row.email, row.name, true));
  return NextResponse.json({ ok: true, backupCodes: codes });
});
