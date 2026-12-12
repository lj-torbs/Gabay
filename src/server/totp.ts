import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// RFC 6238 time-based one-time passwords: HMAC-SHA1, 6 digits, 30-second steps.
// These are the defaults every authenticator app (Google Authenticator, Authy,
// 1Password, Microsoft Authenticator, ...) supports.
const STEP_SECONDS = 30;
const DIGITS = 6;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(bytes: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(text: string): Buffer {
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of text.replace(/=+$/, "").toUpperCase()) {
    const idx = ALPHABET.indexOf(ch);
    if (idx < 0) throw new Error("Invalid base32");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

/** 160-bit secret, as base32 text for authenticator apps. */
export function generateSecret(): string {
  return base32Encode(randomBytes(20));
}

function codeForStep(secret: Buffer, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", secret).update(counter).digest();
  const offset = mac[mac.length - 1] & 0x0f;
  const bin =
    ((mac[offset] & 0x7f) << 24) | (mac[offset + 1] << 16) | (mac[offset + 2] << 8) | mac[offset + 3];
  return String(bin % 10 ** DIGITS).padStart(DIGITS, "0");
}

export const currentStep = (now = Date.now()) => Math.floor(now / 1000 / STEP_SECONDS);

/** Code for a given step. Exposed for tests. */
export function totpCode(secretBase32: string, step = currentStep()): string {
  return codeForStep(base32Decode(secretBase32), step);
}

/**
 * Returns the matching step if `code` is valid within one step either side of now
 * (to tolerate clock drift) and newer than `lastStep`; otherwise null. Rejecting steps
 * at or before `lastStep` stops a captured code being used a second time.
 */
export function verifyTotp(secretBase32: string, code: string, lastStep: number | null, now = Date.now()): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  const secret = base32Decode(secretBase32);
  const nowStep = currentStep(now);
  let matched: number | null = null;
  // Check every window position (no early exit) so timing doesn't reveal which matched.
  for (const step of [nowStep - 1, nowStep, nowStep + 1]) {
    const expected = Buffer.from(codeForStep(secret, step));
    const given = Buffer.from(code);
    if (timingSafeEqual(expected, given) && (lastStep === null || step > lastStep)) matched = step;
  }
  return matched;
}

export function otpauthUri(email: string, secretBase32: string): string {
  const label = encodeURIComponent(`Gabay:${email}`);
  return `otpauth://totp/${label}?secret=${secretBase32}&issuer=Gabay&algorithm=SHA1&digits=${DIGITS}&period=${STEP_SECONDS}`;
}
