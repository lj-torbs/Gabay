import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { authTokens } from "@/db/schema";

export type TokenKind = "verify" | "reset";

const TTL_MINUTES: Record<TokenKind, number> = { verify: 24 * 60, reset: 60 };

const hash = (raw: string) => createHash("sha256").update(raw).digest("hex");

/** Issues a fresh link token and invalidates any earlier one of the same kind. */
export async function createToken(userId: string, kind: TokenKind): Promise<string> {
  const raw = randomBytes(32).toString("base64url");
  await db.delete(authTokens).where(and(eq(authTokens.userId, userId), eq(authTokens.kind, kind)));
  await db.insert(authTokens).values({
    userId,
    kind,
    tokenHash: hash(raw),
    expiresAt: new Date(Date.now() + TTL_MINUTES[kind] * 60_000),
  });
  return raw;
}

/** Looks at a token without using it up (to validate input before consuming). */
export async function peekToken(raw: string, kind: TokenKind): Promise<string | null> {
  if (raw.length < 20 || raw.length > 100) return null;
  const [row] = await db
    .select({ userId: authTokens.userId })
    .from(authTokens)
    .where(
      and(
        eq(authTokens.tokenHash, hash(raw)),
        eq(authTokens.kind, kind),
        isNull(authTokens.usedAt),
        gt(authTokens.expiresAt, new Date())
      )
    )
    .limit(1);
  return row?.userId ?? null;
}

/** Atomically marks a token used. Returns the user id, or null if invalid/expired/used. */
export async function consumeToken(raw: string, kind: TokenKind): Promise<string | null> {
  if (raw.length < 20 || raw.length > 100) return null;
  const [row] = await db
    .update(authTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(authTokens.tokenHash, hash(raw)),
        eq(authTokens.kind, kind),
        isNull(authTokens.usedAt),
        gt(authTokens.expiresAt, new Date())
      )
    )
    .returning({ userId: authTokens.userId });
  return row?.userId ?? null;
}

/** Drops every outstanding link for a user (after a password reset or change). */
export async function revokeTokens(userId: string): Promise<void> {
  await db.delete(authTokens).where(eq(authTokens.userId, userId));
}
