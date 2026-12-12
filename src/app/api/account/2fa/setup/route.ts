import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import QRCode from "qrcode";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { encryptJson } from "@/server/crypto";
import { ApiError, audit, readJson, route } from "@/server/http";
import { generateSecret, otpauthUri } from "@/server/totp";
import { totpAad } from "@/server/two-factor";
import { requirePasswordUser } from "@/server/two-factor-routes";

const body = z.object({ password: z.string().max(128) });

/** Starts setup: makes a fresh secret (not active until a code is confirmed). */
export const POST = route(async (req) => {
  const parsed = body.safeParse(await readJson(req, 2_000));
  if (!parsed.success) throw new ApiError(400, "Enter your password.");
  const row = await requirePasswordUser(parsed.data.password);
  if (row.totpEnabledAt) throw new ApiError(409, "Two-factor is already turned on.");

  const secret = generateSecret();
  await db
    .update(users)
    .set({ totpSecret: encryptJson(secret, totpAad(row.id)), totpLastStep: null, updatedAt: new Date() })
    .where(eq(users.id, row.id));
  const uri = otpauthUri(row.email, secret);
  const qrSvg = await QRCode.toString(uri, { type: "svg", margin: 1, width: 192, errorCorrectionLevel: "M" });
  await audit("2fa.setup.started", req, row.id);
  return NextResponse.json({ secret, uri, qrSvg });
});
