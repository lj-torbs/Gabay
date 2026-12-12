import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is not set. Add it to .env.local.");
}

// Reuse one connection pool across hot reloads in development.
const globalForDb = globalThis as unknown as { __gabaySql?: ReturnType<typeof postgres> };
const sql = globalForDb.__gabaySql ?? postgres(url, { max: 10, idle_timeout: 20 });
if (process.env.NODE_ENV !== "production") globalForDb.__gabaySql = sql;

export const db = drizzle(sql, { schema });
export { sql };
