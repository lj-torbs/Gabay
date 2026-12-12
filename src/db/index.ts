import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// `next build` imports route modules to collect page data without any secrets present.
const buildPlaceholder = process.env.NEXT_PHASE === "phase-production-build" ? "postgres://build@localhost:5432/build" : undefined;
const rawUrl = process.env.DATABASE_URL ?? buildPlaceholder;
// Neon's copy-paste string ends in channel_binding=require, which this driver doesn't
// understand (Postgres would reject it as an unknown setting). TLS is still enforced.
const url = rawUrl?.replace(/([?&])channel_binding=[^&]*&?/, "$1").replace(/[?&]$/, "");
if (!url) {
  throw new Error("DATABASE_URL is not set. Add it to .env.local.");
}

// Reuse one connection pool across hot reloads in development.
const globalForDb = globalThis as unknown as { __gabaySql?: ReturnType<typeof postgres> };
const sql = globalForDb.__gabaySql ?? postgres(url, {
    // Serverless hosts (Vercel) run many instances: keep each pool small there.
    max: Number(process.env.DB_POOL_MAX) || 10,
    idle_timeout: 20,
    // Connection poolers in transaction mode (Neon "-pooler" hosts, PgBouncer, Supabase)
    // can't keep named prepared statements across queries. Turn them off there.
    prepare: !/-pooler\.|pgbouncer=true/.test(url) && process.env.DB_PREPARE !== "0",
  });
if (process.env.NODE_ENV !== "production") globalForDb.__gabaySql = sql;

export const db = drizzle(sql, { schema });
export { sql };
