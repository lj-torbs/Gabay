import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { audit, requireUser, route } from "@/server/http";

/** "Sign out everywhere": invalidates every session token issued so far. */
export const DELETE = route(async (req) => {
  const user = await requireUser();
  await db.update(users).set({ tokenVersion: sql`${users.tokenVersion} + 1` }).where(eq(users.id, user.id));
  await audit("sessions.revoked", req, user.id);
  return NextResponse.json({ ok: true });
});
