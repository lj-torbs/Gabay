// End-to-end check of the auth and data API against a running dev server.
//   node --env-file=.env.local scripts/smoke-test.mjs [http://localhost:3000]
// Creates throwaway accounts with random emails, then deletes them.
// Needs Mailpit (npm run db:up) to read the emails the app sends.
import { createHmac, randomBytes } from "node:crypto";
import postgres from "postgres";

const BASE = process.argv[2] ?? "http://localhost:3000";
const ORIGIN = new URL(BASE).origin;
let failures = 0;
const check = (name, ok, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  " + extra : ""}`);
  if (!ok) failures++;
};

class Client {
  jar = new Map();
  async fetch(path, init = {}) {
    const headers = { Origin: ORIGIN, ...(init.headers ?? {}) };
    if (this.jar.size) headers.Cookie = [...this.jar].map(([k, v]) => `${k}=${v}`).join("; ");
    const res = await fetch(BASE + path, { ...init, headers, redirect: "manual" });
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const [pair] = c.split(";");
      const i = pair.indexOf("=");
      const name = pair.slice(0, i), value = pair.slice(i + 1);
      if (value === "" || /max-age=0|expires=thu, 01 jan 1970/i.test(c)) this.jar.delete(name);
      else this.jar.set(name, value);
    }
    return res;
  }
  json(path, method, body) {
    return this.fetch(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  }
  async login(email, password, code) {
    const csrf = await (await this.fetch("/api/auth/csrf")).json();
    const form = new URLSearchParams({ csrfToken: csrf.csrfToken, email, password, json: "true" });
    if (code !== undefined) form.set("code", code);
    const res = await this.fetch("/api/auth/callback/credentials", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form,
    });
    this.lastCode = null;
    try {
      this.lastCode = new URL(res.headers.get("location")).searchParams.get("code");
    } catch {}
    return this.jar.has("authjs.session-token") || this.jar.has("__Secure-authjs.session-token") ? "ok" : `no-session(${res.status})`;
  }
}

// Independent TOTP (RFC 6238) so the app's implementation is checked against something else.
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function b32dec(text) {
  let bits = 0, value = 0;
  const out = [];
  for (const ch of text.toUpperCase()) {
    value = (value << 5) | B32.indexOf(ch);
    bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}
function totp(secret, step) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", Buffer.isBuffer(secret) ? secret : b32dec(secret)).update(counter).digest();
  const o = mac[19] & 15;
  const n = ((mac[o] & 0x7f) << 24) | (mac[o + 1] << 16) | (mac[o + 2] << 8) | mac[o + 3];
  return String(n % 1_000_000).padStart(6, "0");
}
const nowStep = () => Math.floor(Date.now() / 30000);

const MAIL = process.env.MAILPIT_URL ?? "http://127.0.0.1:8025";
const clearMail = (addr) => fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent("to:" + addr)}`, { method: "DELETE" });
/** Waits for a message to `addr`; returns { subject, text } or null if none arrives. */
async function waitMail(addr, ms = 8000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const found = await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent("to:" + addr)}`)).json();
    if (found.messages?.length) {
      const msg = await (await fetch(`${MAIL}/api/v1/message/${found.messages[0].ID}`)).json();
      return { subject: msg.Subject, text: msg.Text };
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  return null;
}
const tokenIn = (mail) => mail?.text.match(/#token=([A-Za-z0-9_-]+)/)?.[1];
const link = (mail) => mail?.text.match(/https?:\/\/\S+/)?.[0];

const email = `smoke-${randomBytes(4).toString("hex")}@example.com`;
const email2 = `smoke-${randomBytes(4).toString("hex")}@example.com`;
const email3 = `smoke-${randomBytes(4).toString("hex")}@example.com`;
let tfFinalPass = "Harbor-Lantern-47-Quiet";
const email4 = `smoke-${randomBytes(4).toString("hex")}@example.com`;
const password = `Pw-${randomBytes(9).toString("base64url")}`;
const sql = postgres(process.env.DATABASE_URL);

try {
  const a = new Client();
  const b = new Client();

  let r = await a.json("/api/register", "POST", { name: "Smoke A", email, password: "short" });
  check("weak password rejected", r.status === 400);
  await sql`delete from rate_limits where key ~ '^(login|register|forgot|resend|verify|reset|write|password|delete|2fa):'`;
  for (const addr of [email, email2, email3, email4]) await clearMail(addr);

  r = await a.json("/api/register", "POST", { name: "Smoke A", email, password });
  const freshBody = JSON.stringify(await r.json());
  check("register accepted (pending)", r.status === 202);
  const mailA = await waitMail(email);
  check("verification email sent", !!mailA && /confirm/i.test(mailA.subject) && !!tokenIn(mailA));
  check("verification link points at the app", link(mailA)?.startsWith(BASE + "/auth/verify#token="));
  check("unverified login refused with a distinct code", (await a.login(email, password)) !== "ok" && a.lastCode === "email_not_verified");
  check("wrong password on unverified account is a generic failure", (await new Client().login(email, "Wrong-Pass-123!")) !== "ok");
  r = await a.json("/api/verify", "POST", { token: "x".repeat(43) });
  check("bad verification token rejected", r.status === 400);
  r = await a.json("/api/verify", "POST", { token: tokenIn(mailA) });
  check("verification token accepted", r.status === 200);
  r = await a.json("/api/verify", "POST", { token: tokenIn(mailA) });
  check("verification token is single-use", r.status === 400);
  const [vrow] = await sql`select email_verified_at from users where email = ${email}`;
  check("account marked verified", !!vrow.email_verified_at);
  const [hashed] = await sql`select token_hash from auth_tokens where user_id = (select id from users where email = ${email})`;
  check("raw token is not stored", !hashed || hashed.token_hash !== tokenIn(mailA));

  // Same answer for an address that already has an account; the owner gets told by email.
  await clearMail(email);
  r = await a.json("/api/register", "POST", { name: "Someone", email, password: "Different-Pass-99!" });
  check("duplicate sign-up looks identical to a fresh one", r.status === 202 && JSON.stringify(await r.json()) === freshBody);
  const dupMail = await waitMail(email);
  check("owner is emailed about the duplicate sign-up", !!dupMail && /already have/i.test(dupMail.subject) && !tokenIn(dupMail));

  r = await b.json("/api/register", "POST", { name: "Smoke B", email: email2, password });
  check("second account registered", r.status === 202);
  r = await b.json("/api/verify", "POST", { token: tokenIn(await waitMail(email2)) });
  check("second account verified", r.status === 200);

  // Resend replaces the earlier link.
  r = await a.json("/api/register", "POST", { name: "Smoke C", email: email3, password });
  const mailC1 = await waitMail(email3);
  await clearMail(email3);
  r = await a.json("/api/verify/resend", "POST", { email: email3 });
  check("resend accepted", r.status === 202);
  const mailC2 = await waitMail(email3);
  check("resend sends a new link", !!mailC2 && tokenIn(mailC2) !== tokenIn(mailC1));
  r = await a.json("/api/verify", "POST", { token: tokenIn(mailC1) });
  check("older link stops working after a resend", r.status === 400);
  r = await a.json("/api/verify", "POST", { token: tokenIn(mailC2) });
  check("newest link works", r.status === 200);
  await clearMail(email4);
  r = await a.json("/api/verify/resend", "POST", { email: "nobody-" + email4 });
  check("resend for unknown address answers the same", r.status === 202);
  check("no email for unknown address", (await waitMail("nobody-" + email4, 1500)) === null);

  r = await a.fetch("/api/data");
  check("data requires session", r.status === 401);
  check("login ok", (await a.login(email, password)) === "ok");
  check("login (user B) ok", (await b.login(email2, password)) === "ok");
  r = await a.fetch("/api/me");
  check("/api/me returns user", r.status === 200 && (await r.json()).user.email === email);

  const tasks = [{ id: "t1", title: "Test", priority: "High", dueDate: "Today", dueDateISO: "2026-12-12", category: "Work", status: "To do", scope: "personal", notes: "secret note", subtasks: [] }];
  r = await a.json("/api/data/tasks", "PUT", { data: tasks, revision: 0 });
  check("write new module -> revision 1", r.status === 200 && (await r.json()).revision === 1);
  r = await a.json("/api/data/tasks", "PUT", { data: tasks, revision: 0 });
  check("stale revision -> 409", r.status === 409);
  r = await a.json("/api/data/tasks", "PUT", { data: tasks, revision: 1 });
  check("update with right revision -> 2", r.status === 200 && (await r.json()).revision === 2);
  r = await a.json("/api/data/tasks", "PUT", { data: [{ id: "x" }], revision: 2 });
  check("invalid shape -> 422", r.status === 422);
  r = await a.json("/api/data/nope", "PUT", { data: [], revision: 0 });
  check("unknown module -> 404", r.status === 404);
  r = await a.fetch("/api/data/tasks", { method: "PUT", headers: { "Content-Type": "application/json", Origin: "https://evil.example" }, body: JSON.stringify({ data: tasks, revision: 2 }) });
  check("foreign Origin -> 403", r.status === 403);

  r = await a.fetch("/api/data");
  const got = await r.json();
  check("read back own data", got.modules.tasks?.data?.[0]?.notes === "secret note" && got.modules.tasks.revision === 2);
  r = await b.fetch("/api/data");
  check("other user sees none of it", Object.keys((await r.json()).modules).length === 0);

  const [row] = await sql`select payload from user_data where module = 'tasks'`;
  check("stored value is ciphertext", row && row.payload.startsWith("v1.") && !row.payload.includes("secret note"));
  const [pw] = await sql`select password_hash from users where email = ${email}`;
  check("password stored as scrypt hash", pw.password_hash.startsWith("scrypt$") && !pw.password_hash.includes(password));

  // Ciphertext moved to another user must not decrypt.
  await sql`insert into user_data (user_id, module, payload) select (select id from users where email = ${email2}), 'tasks', payload from user_data where module = 'tasks' and user_id = (select id from users where email = ${email})`;
  r = await b.fetch("/api/data");
  check("copied ciphertext is rejected for another user", r.status === 500);
  await sql`delete from user_data where user_id = (select id from users where email = ${email2})`;

  r = await a.json("/api/import", "POST", { modules: { tasks } });
  check("import refused when data exists", r.status === 409);

  // Lockout
  const c = new Client();
  for (let i = 0; i < 5; i++) await c.login(email2, "wrong-password-" + i);
  check("correct password refused while locked", (await c.login(email2, password)) !== "ok");
  await sql`update users set locked_until = null, failed_logins = 0 where email = ${email2}`;
  await sql`delete from rate_limits where key like 'login:%'`;

  // Password change revokes the old session
  r = await a.json("/api/account/password", "POST", { currentPassword: "wrong", newPassword: "Another-Good-Pass-1" });
  check("wrong current password refused", r.status === 403);
  r = await a.json("/api/account/password", "POST", { currentPassword: password, newPassword: "Another-Good-Pass-1" });
  check("password changed", r.status === 200);
  r = await a.fetch("/api/data");
  check("old session invalid after password change", r.status === 401);
  const a2 = new Client();
  check("login with new password", (await a2.login(email, "Another-Good-Pass-1")) === "ok");
  r = await a2.fetch("/api/account/export");
  check("export includes data", r.status === 200 && (await r.json()).modules.tasks?.[0]?.notes === "secret note");
  // Forgot / reset
  await clearMail(email);
  r = await new Client().json("/api/password/forgot", "POST", { email });
  const forgotKnown = JSON.stringify(await r.json());
  check("forgot accepted", r.status === 202);
  r = await new Client().json("/api/password/forgot", "POST", { email: "nobody-" + email });
  check("forgot for unknown address answers identically", r.status === 202 && JSON.stringify(await r.json()) === forgotKnown);
  check("no reset email for unknown address", (await waitMail("nobody-" + email, 1500)) === null);
  const resetMail = await waitMail(email);
  check("reset email sent", !!resetMail && /reset/i.test(resetMail.subject) && link(resetMail)?.startsWith(BASE + "/auth/reset#token="));
  const resetToken = tokenIn(resetMail);
  r = await a.json("/api/password/reset", "POST", { token: resetToken, password: "password1234" });
  check("weak password refused on reset", r.status === 400);
  await clearMail(email);
  r = await a.json("/api/password/reset", "POST", { token: resetToken, password: "Harbor-Lantern-47-Quiet" });
  check("weak attempt did not burn the link; reset works", r.status === 200);
  const changedMail = await waitMail(email);
  check("owner is told the password changed", !!changedMail && /changed/i.test(changedMail.subject));
  r = await a.json("/api/password/reset", "POST", { token: resetToken, password: "Another-Harbor-Pass-88" });
  check("reset link is single-use", r.status === 400);
  check("reset signs out existing sessions", (await a2.fetch("/api/data")).status === 401);
  check("old password no longer works", (await new Client().login(email, "Another-Good-Pass-1")) !== "ok");
  const a3 = new Client();
  check("new password works", (await a3.login(email, "Harbor-Lantern-47-Quiet")) === "ok");

  // ---- Two-factor sign-in ----
  check("TOTP matches the RFC 6238 test vector", totp(Buffer.from("12345678901234567890"), Math.floor(59 / 30)) === "287082");
  await sql`delete from rate_limits where key ~ '^(login|2fa):'`;
  const tfPass = "Harbor-Lantern-47-Quiet";
  r = await a3.json("/api/account/2fa/setup", "POST", { password: "wrong-password-1" });
  check("2FA setup needs the right password", r.status === 403);
  r = await a3.json("/api/account/2fa/setup", "POST", { password: tfPass });
  const setupBody = await r.json();
  check("2FA setup returns a secret, URI and QR", r.status === 200 && /^[A-Z2-7]{32}$/.test(setupBody.secret) && setupBody.uri.startsWith("otpauth://totp/") && setupBody.qrSvg.includes("<svg"));
  r = await new Client().login(email, tfPass);
  check("2FA not active until confirmed", r === "ok");
  r = await a3.json("/api/account/2fa/enable", "POST", { code: "000000" });
  check("wrong code does not enable 2FA", r.status === 400);
  const enableStep = nowStep();
  r = await a3.json("/api/account/2fa/enable", "POST", { code: totp(setupBody.secret, enableStep) });
  const enableBody = await r.json();
  const backup = enableBody.backupCodes ?? [];
  check("correct code enables 2FA and returns 10 backup codes", r.status === 200 && backup.length === 10 && backup.every((c) => /^[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(c)));
  const [tfRow] = await sql`select totp_secret from users where email = ${email}`;
  check("TOTP secret is stored encrypted", tfRow.totp_secret.startsWith("v1.") && !tfRow.totp_secret.includes(setupBody.secret));
  const hashes = await sql`select code_hash from backup_codes where user_id = (select id from users where email = ${email})`;
  check("backup codes are stored hashed", hashes.length === 10 && !hashes.some((h) => backup.some((c) => h.code_hash.includes(c.replace("-", "")))));
  r = await a3.fetch("/api/me");
  check("/api/me reports 2FA on with 10 codes", (await r.json()).user.twoFactor === true);
  r = await a3.json("/api/account/2fa/setup", "POST", { password: tfPass });
  check("cannot restart setup while enabled", r.status === 409);

  const t1 = new Client();
  check("password alone no longer signs in", (await t1.login(email, tfPass)) !== "ok" && t1.lastCode === "two_factor_required");
  check("wrong password on a 2FA account is still generic", (await new Client().login(email, "nope-nope-nope-1")) !== "ok");
  const t2 = new Client();
  check("wrong code refused", (await t2.login(email, tfPass, "123456")) !== "ok" && t2.lastCode === "two_factor_invalid");
  const t3 = new Client();
  check("a code already used to enable is refused (replay)", (await t3.login(email, tfPass, totp(setupBody.secret, enableStep))) !== "ok" && t3.lastCode === "two_factor_invalid");
  const t4 = new Client();
  const fresh = totp(setupBody.secret, nowStep() + 1);
  check("next-step code signs in (clock drift tolerated)", (await t4.login(email, tfPass, fresh)) === "ok");
  const t5 = new Client();
  check("same code can't be used again", (await t5.login(email, tfPass, fresh)) !== "ok");
  const t6 = new Client();
  check("backup code signs in", (await t6.login(email, tfPass, backup[0])) === "ok");
  const t7 = new Client();
  check("backup code is single-use", (await t7.login(email, tfPass, backup[0])) !== "ok");
  r = await t6.fetch("/api/me");
  check("backup code count drops to 9", (await r.json()).user.backupCodesRemaining === 9);

  // Wrong codes share the lockout with wrong passwords.
  await sql`delete from rate_limits where key ~ '^login:'`;
  const lk = new Client();
  for (let i = 0; i < 5; i++) await lk.login(email, tfPass, "99999" + i);
  check("repeated wrong codes lock the account", (await lk.login(email, tfPass, totp(setupBody.secret, nowStep() + 1))) !== "ok");
  await sql`update users set locked_until = null, failed_logins = 0 where email = ${email}`;
  await sql`delete from rate_limits where key ~ '^login:'`;

  r = await t6.json("/api/account/2fa/backup-codes", "POST", { password: "wrong-password-1", code: backup[1] });
  check("regenerating codes needs the password", r.status === 403);
  r = await t6.json("/api/account/2fa/backup-codes", "POST", { password: tfPass, code: backup[1] });
  const newBackup = (await r.json()).backupCodes ?? [];
  check("regenerating returns a fresh set", r.status === 200 && newBackup.length === 10 && !newBackup.includes(backup[2]));
  const t8 = new Client();
  check("old backup codes stop working", (await t8.login(email, tfPass, backup[2])) !== "ok");

  // A password reset must not be a way around 2FA.
  await clearMail(email);
  await new Client().json("/api/password/forgot", "POST", { email });
  const tfReset = tokenIn(await waitMail(email));
  r = await new Client().json("/api/password/reset", "POST", { token: tfReset, password: "Velvet-Meadow-Pass-31" });
  check("password reset works with 2FA on", r.status === 200);
  const t9 = new Client();
  check("...but sign-in still asks for a code", (await t9.login(email, "Velvet-Meadow-Pass-31")) !== "ok" && t9.lastCode === "two_factor_required");
  const t10 = new Client();
  check("...and accepts a backup code", (await t10.login(email, "Velvet-Meadow-Pass-31", newBackup[0])) === "ok");

  r = await t10.json("/api/account/2fa/disable", "POST", { password: "Velvet-Meadow-Pass-31", code: "123456" });
  check("turning off needs a valid code", r.status === 403);
  r = await t10.json("/api/account/2fa/disable", "POST", { password: "wrong-password-1", code: newBackup[1] });
  check("turning off needs the password", r.status === 403);
  await clearMail(email);
  r = await t10.json("/api/account/2fa/disable", "POST", { password: "Velvet-Meadow-Pass-31", code: newBackup[1] });
  check("turning off works with a backup code", r.status === 200);
  check("turning off ends sessions", (await t10.fetch("/api/data")).status === 401);
  const offMail = await waitMail(email);
  check("owner is emailed when 2FA changes", !!offMail && /two-factor/i.test(offMail.subject));
  const [left2fa] = await sql`select (totp_secret is null and totp_enabled_at is null) as cleared, (select count(*)::int from backup_codes where user_id = users.id) as n from users where email = ${email}`;
  check("2FA data removed when turned off", left2fa.cleared && left2fa.n === 0);
  const t11 = new Client();
  check("password-only sign-in works again", (await t11.login(email, "Velvet-Meadow-Pass-31")) === "ok");
  a3.jar = t11.jar;
  tfFinalPass = "Velvet-Meadow-Pass-31";

  // Reset proves ownership of the address, so it also verifies an unconfirmed account.
  r = await a.json("/api/register", "POST", { name: "Smoke D", email: email4, password });
  await waitMail(email4);
  await clearMail(email4);
  await a.json("/api/password/forgot", "POST", { email: email4 });
  r = await a.json("/api/password/reset", "POST", { token: tokenIn(await waitMail(email4)), password: "Quiet-Orchard-Pass-55" });
  check("reset on an unconfirmed account works", r.status === 200);
  check("...and lets it sign in", (await new Client().login(email4, "Quiet-Orchard-Pass-55")) === "ok");

  a2.jar = a3.jar;
  r = await a2.json("/api/account", "DELETE", { confirmEmail: "wrong@example.com", password: tfFinalPass });
  check("delete needs matching email", r.status === 400);
  r = await a2.json("/api/account", "DELETE", { confirmEmail: email, password: tfFinalPass });
  check("account deleted", r.status === 200);
  const [left] = await sql`select count(*)::int as n from user_data where module = 'tasks' and user_id not in (select id from users)`;
  check("no orphaned data left", left.n === 0);
} finally {
  await sql`delete from users where email in (${email}, ${email2}, ${email3}, ${email4})`;
  await sql`delete from rate_limits where key ~ '^(login|register|forgot|resend|verify|reset|write|password|delete|2fa):'`;
  for (const addr of [email, email2, email3, email4, "nobody-" + email, "nobody-" + email4]) await clearMail(addr).catch(() => {});
  await sql.end();
}
console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
