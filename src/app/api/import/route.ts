import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { userData } from "@/db/schema";
import { encryptJson } from "@/server/crypto";
import { ApiError, audit, readJson, requireUser, route } from "@/server/http";
import { MODULE_NAMES, MODULE_SCHEMAS } from "@/server/modules";

/**
 * One-time import of the data that used to live only in this browser. Refused if the
 * account already has any data, so it can never overwrite something newer.
 */
export const POST = route(async (req) => {
  const user = await requireUser();
  const body = z.object({ modules: z.record(z.string(), z.unknown()) }).safeParse(await readJson(req, 8_000_000));
  if (!body.success) throw new ApiError(400, "Invalid request.");

  const existing = await db.select({ m: userData.module }).from(userData).where(eq(userData.userId, user.id)).limit(1);
  if (existing.length > 0) throw new ApiError(409, "This account already has data, so nothing was imported.");

  const rows: { userId: string; module: string; payload: string; revision: number }[] = [];
  for (const name of MODULE_NAMES) {
    const raw = body.data.modules[name];
    if (raw === undefined) continue;
    const checked = MODULE_SCHEMAS[name].safeParse(raw);
    if (!checked.success) throw new ApiError(422, `The "${name}" data didn't pass validation.`);
    rows.push({ userId: user.id, module: name, payload: encryptJson(checked.data, `${user.id}:${name}`), revision: 1 });
  }
  if (rows.length === 0) throw new ApiError(400, "Nothing to import.");
  await db.insert(userData).values(rows).onConflictDoNothing();
  await audit("data.import", req, user.id);
  return NextResponse.json({ imported: rows.length });
});
