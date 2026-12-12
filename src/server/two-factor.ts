import { createHash, randomInt } from "node:crypto";
import { and, eq, isNull, or, lt } from "drizzle-orm";
import { db } from "@/db";
import { backupCodes, users } from "@/db/schema";
import { decryptJson } from "@/server/crypto";
import { verifyTotp } from "@/server/totp";

// No 0/O/1/I/L so codes survive being read off a screen or paper.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_COUNT = 10;
const CODE_LENGTH = 10;

export const totpAad = (userId: string) => `totp:${userId}`;

const normalise = (code: string) => code.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
const hashCode = (userId: string, code: string) =>
  createHash("sha256").update(`${userId}:${normalise(code)}`).digest("hex");

/** Replaces all backup codes. Returns the plain codes, formatted XXXXX-XXXXX, once. */
export async function generateBackupCodes(userId: string): Promise<string[]> {
  const codes = Array.from({ length: CODE_COUNT }, () =>
    Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("")
  );
  await db.transaction(async (tx) => {
    await tx.delete(backupCodes).where(eq(backupCodes.userId, userId));
    await tx.insert(backupCodes).values(codes.map((c) => ({ userId, codeHash: hashCode(userId, c) })));
  });
  return codes.map((c) => `${c.slice(0, 5)}-${c.slice(5)}`);
}

export async function remainingBackupCodes(userId: string): Promise<number> {
  const rows = await db
    .select({ id: backupCodes.id })
    .from(backupCodes)
    .where(and(eq(backupCodes.userId, userId), isNull(backupCodes.usedAt)));
  return rows.length;
}

type Factor = { id: string; totpSecret: string | null; totpLastStep: number | null };

/**
 * Checks an authenticator code or a backup code. A code is consumed atomically, so
 * it can't succeed twice even under concurrent requests.
 * Returns "totp", "backup", or null.
 */
export async function consumeSecondFactor(user: Factor, input: string): Promise<"totp" | "backup" | null> {
  const code = input.trim();
  if (/^\d{3}\s?\d{3}$/.test(code)) {
    if (!user.totpSecret) return null;
    const secret = decryptJson<string>(user.totpSecret, totpAad(user.id));
    const step = verifyTotp(secret, code.replace(/\s/g, ""), user.totpLastStep);
    if (step === null) return null;
    const [claimed] = await db
      .update(users)
      .set({ totpLastStep: step })
      .where(and(eq(users.id, user.id), or(isNull(users.totpLastStep), lt(users.totpLastStep, step))))
      .returning({ id: users.id });
    return claimed ? "totp" : null;
  }
  if (normalise(code).length === CODE_LENGTH) {
    const [used] = await db
      .update(backupCodes)
      .set({ usedAt: new Date() })
      .where(
        and(eq(backupCodes.userId, user.id), eq(backupCodes.codeHash, hashCode(user.id, code)), isNull(backupCodes.usedAt))
      )
      .returning({ id: backupCodes.id });
    return used ? "backup" : null;
  }
  return null;
}
