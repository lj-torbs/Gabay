# Gabay backend

Accounts, sessions and per-user data now live on the server (Postgres), not in the browser.

## Run it

```powershell
npm run db:up        # start Postgres (port 54329) and the Mailpit test mailbox (SMTP 1025, UI http://127.0.0.1:8025)
npm run db:migrate   # create/upgrade tables
npm run dev
npm run smoke        # end-to-end API checks against the running dev server
```

Secrets live in `.env.local` (git-ignored): `DATABASE_URL`, `GABAY_DB_PASSWORD`,
`DATA_ENCRYPTION_KEY`, `AUTH_SECRET`, `AUTH_URL`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`,
`SMTP_URL`, `EMAIL_FROM`.
**Back up `DATA_ENCRYPTION_KEY`.** Lose it and stored data cannot be decrypted. Restart the dev
server after changing `.env.local`.

## How it works

| Piece | Where |
|---|---|
| Tables (`users`, `user_data`, `rate_limits`, `audit_log`) | `src/db/schema.ts`, SQL in `drizzle/` |
| Sign-in (email + password, Google), JWT cookie, 7-day expiry | `src/auth.ts`, `src/auth.config.ts` |
| Route guard (redirect to `/auth` when signed out) | `src/proxy.ts` |
| Registration, email verification, password reset | `src/app/api/register`, `api/verify`, `api/password/*`, pages `src/app/auth/verify`, `auth/reset` |
| Two-factor (TOTP, backup codes) | `src/server/totp.ts`, `two-factor.ts`, `api/account/2fa/*`, `components/TwoFactorSettings.tsx` |
| Email sending, tokens, templates | `src/server/mailer.ts`, `auth-tokens.ts`, `email-templates.ts`, `mail-queue.ts` |
| Data API (`GET /api/data`, `PUT /api/data/[module]`, `POST /api/import`) | `src/app/api/data`, `src/app/api/import` |
| Account (change password, sign out everywhere, export, delete) | `src/app/api/account/*`, UI in Settings |
| Validation of every stored document | `src/server/modules.ts` (zod) |
| Hashing, encryption | `src/server/crypto.ts` |
| Client load/save/conflict handling | `src/lib/store.tsx`, `src/lib/server-sync.ts` |

Data is stored as one encrypted document per module per user (budgets, tasks, notes, ...), each
with a revision number. A save quoting an old revision gets a 409, so two devices can't silently
overwrite each other; the client then loads the newer copy and tells the user.

## Email

Verification and password reset send real email over SMTP. Locally, `npm run db:up` starts
**Mailpit**, which catches every message instead of delivering it; read them at
http://127.0.0.1:8025. `.env.local` already points at it:

```
SMTP_URL=smtp://127.0.0.1:1025
EMAIL_FROM="Gabay <no-reply@gabay.local>"
```

For production put your provider's SMTP details there, for example Resend
(`smtps://resend:API_KEY@smtp.resend.com:465`), Amazon SES, SendGrid or Postmark, and use a
sender on a domain you have verified with the provider (set up SPF, DKIM and DMARC or mail
will land in spam). Links in emails are built from `AUTH_URL`, never from request headers.

How it behaves:

- **Sign-up** creates the account unverified and emails a link (valid 24 hours). Password sign-in is refused until the link is opened. Google sign-in counts as verified.
- **Password reset** emails a link (valid 1 hour, single use). Setting a new password signs out every device, unlocks the account, and also confirms the email (the link proves ownership). A "your password was changed" notice goes to the owner after a reset or a change in Settings.
- **No account enumeration.** Sign-up, resend and forgot-password answer identically whether or not the address has an account. A sign-up for an address that already has an account emails its owner instead. Emails are sent after the response, so timing doesn't leak either.
- **Tokens** are 256-bit random values, stored only as SHA-256 hashes, single use, and replaced when a new one is requested. They travel in the URL fragment (`#token=`), so mail scanners that pre-fetch links can't use them up, and the page removes the fragment from the address bar after reading it.
- **Limits:** 3 emails per address per hour for each of sign-up, resend and reset, plus per-address limits on each endpoint.
- If `SMTP_URL`/`EMAIL_FROM` are missing, sign-up and forgot-password return a clear "can't send email" error rather than pretending to succeed.
- A sign-up retried for an address that never confirmed replaces the earlier password, so an abandoned or hostile attempt can't keep a way in. Residual risk: someone who re-registers an address between its owner signing up and confirming could set the password the owner then confirms. Rare, but it is why the confirmation email says to ignore it if you didn't sign up.

## Two-factor sign-in

Password accounts can turn on authenticator-app codes in **Settings → Account & security**
(Google Authenticator, 1Password, Authy, Microsoft Authenticator and others). It is optional.

- **Standard TOTP** (RFC 6238: SHA-1, 6 digits, 30 seconds), tolerating one step of clock drift. The implementation is checked against the RFC's test vector.
- **Setup** needs the password, shows a QR code and a typed key, and only switches on after a first valid code. The secret is encrypted at rest like all user data, bound to the user.
- **10 backup codes**, shown once, stored only as hashes, each usable once. Regenerating replaces the set.
- **Sign-in** checks the password first; only then is a code asked for, so a stranger learns nothing. A code works once (a used step is remembered), and wrong codes count toward the same 5-failure, 15-minute lockout as wrong passwords.
- **Turning it off or regenerating codes** needs the password and a valid code, and turning it off ends every session. The owner is emailed when two-factor is turned on or off.
- **Password reset does not bypass it.** Someone with only the mailbox still needs a code or backup code to sign in.
- **Lost phone and no backup codes:** there is no self-service recovery, by design (it would be the weak point). Recover by editing the database, or add an admin step if you host this for other people.

## Security measures

- Passwords: scrypt (N=2^17, r=8, p=1), per-password salt, 10+ character policy with a common-password check. Unknown emails take the same time as wrong passwords.
- Brute force: 10 attempts per email and 40 per address per 15 minutes, plus a 15-minute lock after 5 consecutive failures. Counters live in Postgres.
- Sessions: HttpOnly, SameSite=Lax cookie (Secure over HTTPS). Changing the password or "Sign out everywhere" bumps `token_version`, which invalidates every earlier session. Each API call re-checks it against the database.
- Data at rest: AES-256-GCM per document, with the user id and module name bound in as authenticated data, so a ciphertext copied to another user fails to decrypt.
- Every query is scoped to the signed-in user id taken from the session, never from the request.
- CSRF: state-changing endpoints require a same-origin `Origin` header and a JSON body.
- Input: strict zod schemas with length and count caps; 2 MB request cap (8 MB for import).
- Headers: CSP, `X-Frame-Options: DENY`, `nosniff`, referrer and permissions policies, COOP, HSTS in production.
- Google sign-in only accepts emails Google reports as verified. Linking Google to a password account that was never confirmed removes that password (it may have been set by someone else); a confirmed account keeps it and gains Google sign-in.
- Audit log of sign-ins, failures, lockouts, password changes, exports, deletions.

## Not done yet (be aware)

- Two-factor covers password sign-in only. Google accounts rely on Google's own 2-step verification. There are no passkeys or SMS codes.
- The CSP still allows `'unsafe-inline'` scripts (Next.js hydration and the theme bootstrap need it). Moving to nonces means rendering every page dynamically.
- Documents are encrypted blobs, so the server can't query inside them (no server-side search or reports). Fine for a personal app; moving a module to real tables later is a migration per module.
- Behind a reverse proxy, set `TRUST_PROXY=1` so per-address limits use the real client address, and set `AUTH_URL` to the public https URL.

## Before going live

1. Managed Postgres with TLS (`?sslmode=require`) and backups; a new `DATABASE_URL`.
2. Production secrets: new `AUTH_SECRET`, new `DATA_ENCRYPTION_KEY` stored in a secrets manager.
3. `AUTH_URL=https://your-domain`, add the redirect URI `https://your-domain/api/auth/callback/google` in Google Cloud, and publish the consent screen.
4. Put your email provider's `SMTP_URL` and a verified-domain `EMAIL_FROM` in the production environment, and send a test sign-up to a real inbox.
