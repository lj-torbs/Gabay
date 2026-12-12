# Gabay backend

Accounts, sessions and per-user data now live on the server (Postgres), not in the browser.

## Run it

```powershell
npm run db:up        # start Postgres in Docker (port 54329, local only)
npm run db:migrate   # create/upgrade tables
npm run dev
npm run smoke        # end-to-end API checks against the running dev server
```

Secrets live in `.env.local` (git-ignored): `DATABASE_URL`, `GABAY_DB_PASSWORD`,
`DATA_ENCRYPTION_KEY`, `AUTH_SECRET`, `AUTH_URL`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`.
**Back up `DATA_ENCRYPTION_KEY`.** Lose it and stored data cannot be decrypted. Restart the dev
server after changing `.env.local`.

## How it works

| Piece | Where |
|---|---|
| Tables (`users`, `user_data`, `rate_limits`, `audit_log`) | `src/db/schema.ts`, SQL in `drizzle/` |
| Sign-in (email + password, Google), JWT cookie, 7-day expiry | `src/auth.ts`, `src/auth.config.ts` |
| Route guard (redirect to `/auth` when signed out) | `src/proxy.ts` |
| Registration | `src/app/api/register` |
| Data API (`GET /api/data`, `PUT /api/data/[module]`, `POST /api/import`) | `src/app/api/data`, `src/app/api/import` |
| Account (change password, sign out everywhere, export, delete) | `src/app/api/account/*`, UI in Settings |
| Validation of every stored document | `src/server/modules.ts` (zod) |
| Hashing, encryption | `src/server/crypto.ts` |
| Client load/save/conflict handling | `src/lib/store.tsx`, `src/lib/server-sync.ts` |

Data is stored as one encrypted document per module per user (budgets, tasks, notes, ...), each
with a revision number. A save quoting an old revision gets a 409, so two devices can't silently
overwrite each other; the client then loads the newer copy and tells the user.

## Security measures

- Passwords: scrypt (N=2^17, r=8, p=1), per-password salt, 10+ character policy with a common-password check. Unknown emails take the same time as wrong passwords.
- Brute force: 10 attempts per email and 40 per address per 15 minutes, plus a 15-minute lock after 5 consecutive failures. Counters live in Postgres.
- Sessions: HttpOnly, SameSite=Lax cookie (Secure over HTTPS). Changing the password or "Sign out everywhere" bumps `token_version`, which invalidates every earlier session. Each API call re-checks it against the database.
- Data at rest: AES-256-GCM per document, with the user id and module name bound in as authenticated data, so a ciphertext copied to another user fails to decrypt.
- Every query is scoped to the signed-in user id taken from the session, never from the request.
- CSRF: state-changing endpoints require a same-origin `Origin` header and a JSON body.
- Input: strict zod schemas with length and count caps; 2 MB request cap (8 MB for import).
- Headers: CSP, `X-Frame-Options: DENY`, `nosniff`, referrer and permissions policies, COOP, HSTS in production.
- Google sign-in only accepts emails Google reports as verified. Linking Google to an existing password account removes that password (sign-up isn't email-verified yet, so the password could belong to someone else).
- Audit log of sign-ins, failures, lockouts, password changes, exports, deletions.

## Not done yet (be aware)

- **No email service**, so no email verification and no "forgot password" reset. The forgot-password screen says so.
- No two-factor authentication.
- The CSP still allows `'unsafe-inline'` scripts (Next.js hydration and the theme bootstrap need it). Moving to nonces means rendering every page dynamically.
- Documents are encrypted blobs, so the server can't query inside them (no server-side search or reports). Fine for a personal app; moving a module to real tables later is a migration per module.
- Behind a reverse proxy, set `TRUST_PROXY=1` so per-address limits use the real client address, and set `AUTH_URL` to the public https URL.

## Before going live

1. Managed Postgres with TLS (`?sslmode=require`) and backups; a new `DATABASE_URL`.
2. Production secrets: new `AUTH_SECRET`, new `DATA_ENCRYPTION_KEY` stored in a secrets manager.
3. `AUTH_URL=https://your-domain`, add the redirect URI `https://your-domain/api/auth/callback/google` in Google Cloud, and publish the consent screen.
4. Connect an email provider, then add verification and password reset.
