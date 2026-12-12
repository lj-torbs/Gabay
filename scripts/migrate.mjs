import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set (set it, or run with --env-file=.env.local).");
  // Migrations run DDL: use the direct host rather than a connection pooler, and drop
  // channel_binding, which the driver doesn't understand (TLS is still enforced).
  const direct = url
    .replace("-pooler.", ".")
    .replace(/([?&])channel_binding=[^&]*&?/, "$1")
    .replace(/[?&]$/, "");
  const sql = postgres(direct, { max: 1 });
  await migrate(drizzle(sql), { migrationsFolder: "./drizzle" });
  await sql.end();
  console.log("Migrations applied.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
