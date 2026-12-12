import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userData } from "@/db/schema";
import { decryptJson } from "@/server/crypto";
import { audit, requireUser, route } from "@/server/http";

/** Everything we hold for the signed-in user, as a downloadable JSON file. */
export const GET = route(async (req) => {
  const user = await requireUser();
  const rows = await db.select().from(userData).where(eq(userData.userId, user.id));
  const modules: Record<string, unknown> = {};
  for (const row of rows) modules[row.module] = decryptJson(row.payload, `${user.id}:${row.module}`);
  await audit("data.export", req, user.id);
  return new NextResponse(
    JSON.stringify({ exportedAt: new Date().toISOString(), account: { email: user.email, name: user.name }, modules }, null, 2),
    { headers: { "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="gabay-export.json"' } }
  );
});
