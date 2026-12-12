import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, audit, readJson, route } from "@/server/http";
import { consumeSecondFactor, generateBackupCodes } from "@/server/two-factor";
import { requirePasswordUser } from "@/server/two-factor-routes";

const body = z.object({ password: z.string().max(128), code: z.string().trim().max(40) });

/** Replaces all backup codes with a fresh set. Old codes stop working. */
export const POST = route(async (req) => {
  const parsed = body.safeParse(await readJson(req, 2_000));
  if (!parsed.success) throw new ApiError(400, "Enter your password and a code.");
  const row = await requirePasswordUser(parsed.data.password);
  if (!row.totpEnabledAt) throw new ApiError(400, "Two-factor is not turned on.");
  if (!(await consumeSecondFactor(row, parsed.data.code))) {
    throw new ApiError(403, "That code didn't work. If you just used one, wait for the next code.");
  }
  const codes = await generateBackupCodes(row.id);
  await audit("2fa.codes.regenerated", req, row.id);
  return NextResponse.json({ ok: true, backupCodes: codes });
});
