import { connection, NextResponse } from "next/server";
import { sql } from "@/db";

/**
 * Liveness and readiness for load balancers, Docker and uptime monitors.
 * Public by design, so it reveals nothing: just ok or not, no versions or details.
 */
export async function GET() {
  await connection();
  try {
    await Promise.race([
      sql`select 1`,
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 3000)),
    ]);
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
