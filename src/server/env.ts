/**
 * Production environment check. Run once when the server starts, so a missing or
 * malformed secret stops the deploy immediately instead of failing on the first
 * sign-in. Reports variable NAMES and the problem only, never values.
 */
type Env = Record<string, string | undefined>;

export function envProblems(env: Env): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  const db = env.DATABASE_URL;
  if (!db) errors.push("DATABASE_URL is not set.");
  else if (!/^postgres(ql)?:\/\//.test(db)) errors.push("DATABASE_URL must start with postgres:// or postgresql://.");

  const secret = env.AUTH_SECRET;
  if (!secret) errors.push("AUTH_SECRET is not set (generate one with: openssl rand -base64 33).");
  else if (secret.length < 32) errors.push("AUTH_SECRET is too short; use at least 32 characters.");

  const key = env.DATA_ENCRYPTION_KEY;
  if (!key) errors.push("DATA_ENCRYPTION_KEY is not set (generate one with: openssl rand -base64 32).");
  else if (Buffer.from(key, "base64").length !== 32) errors.push("DATA_ENCRYPTION_KEY must decode to exactly 32 bytes (base64).");

  const url = env.AUTH_URL;
  if (!url) errors.push("AUTH_URL is not set (the public address, e.g. https://gabay.example.com).");
  else {
    try {
      const u = new URL(url);
      if (u.protocol !== "https:") errors.push("AUTH_URL must be an https:// address in production.");
      if (u.pathname !== "/" && u.pathname !== "") errors.push("AUTH_URL must not include a path.");
    } catch {
      errors.push("AUTH_URL is not a valid URL.");
    }
  }

  if (!env.SMTP_URL) errors.push("SMTP_URL is not set; sign-up and password reset need email.");
  else if (!/^smtps?:\/\//.test(env.SMTP_URL)) errors.push("SMTP_URL must start with smtp:// or smtps://.");
  if (!env.EMAIL_FROM) errors.push("EMAIL_FROM is not set (e.g. Gabay <no-reply@your-domain>).");

  if (Boolean(env.AUTH_GOOGLE_ID) !== Boolean(env.AUTH_GOOGLE_SECRET)) {
    errors.push("Set both AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET, or neither.");
  }

  if (env.TRUST_PROXY !== "1") {
    warnings.push(
      "TRUST_PROXY is not 1. Behind Caddy or Vercel every visitor looks like one address, so rate limits are shared by everyone. Set TRUST_PROXY=1."
    );
  }
  return { errors, warnings };
}

export function checkEnv(env: Env = process.env): void {
  const { errors, warnings } = envProblems(env);
  for (const w of warnings) console.warn(`[gabay] warning: ${w}`);
  if (errors.length > 0) {
    throw new Error(`Gabay can't start. Fix the environment:\n - ${errors.join("\n - ")}`);
  }
  console.log("[gabay] environment OK");
}
