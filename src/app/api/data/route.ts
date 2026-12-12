import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userData } from "@/db/schema";
import { decryptJson } from "@/server/crypto";
import { requireUser, route } from "@/server/http";
import { isModuleName } from "@/server/modules";

/** Every stored module for the signed-in user, decrypted, with its revision. */
export const GET = route(async () => {
  const user = await requireUser();
  const rows = await db.select().from(userData).where(eq(userData.userId, user.id));
  const modules: Record<string, { data: unknown; revision: number }> = {};
  for (const row of rows) {
    if (!isModuleName(row.module)) continue;
    modules[row.module] = {
      data: decryptJson(row.payload, `${user.id}:${row.module}`),
      revision: row.revision,
    };
  }
  return NextResponse.json({ modules });
});
