import { sql as dsql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";

export interface LimitResult {
  ok: boolean;
  retryAfterSeconds: number;
}

/**
 * Fixed-window limiter stored in Postgres, so it survives restarts and is shared
 * across server instances. One atomic upsert per call.
 */
export async function rateLimit(key: string, max: number, windowSeconds: number): Promise<LimitResult> {
  const resetAt = new Date(Date.now() + windowSeconds * 1000);
  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: dsql`case when ${rateLimits.resetAt} <= now() then 1 else ${rateLimits.count} + 1 end`,
        resetAt: dsql`case when ${rateLimits.resetAt} <= now() then ${resetAt.toISOString()}::timestamptz else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ count: rateLimits.count, resetAt: rateLimits.resetAt });
  const retryAfterSeconds = Math.max(1, Math.ceil((row.resetAt.getTime() - Date.now()) / 1000));
  return { ok: row.count <= max, retryAfterSeconds };
}

export async function clearRateLimit(key: string): Promise<void> {
  await db.delete(rateLimits).where(dsql`${rateLimits.key} = ${key}`);
}
