# Deploying Gabay

Two supported paths. Pick one.

| | **A. Oracle Cloud VM** (recommended) | **B. Vercel + hosted Postgres** |
|---|---|---|
| What runs | One server: Caddy (HTTPS), the app, Postgres, in Docker | Vercel runs the app; Postgres is a separate service |
| Cost | Free with Oracle's Always Free tier | Vercel plan + a Postgres service (both have free tiers; Vercel's free Hobby plan is for non-commercial use only) |
| Your data | On your own disk, you manage backups | In the database provider's care, they offer backups |
| Upkeep | You patch the server and Docker | Almost none |
| Tested here | Built and run end to end as containers, including HTTPS, sign-up with email, backup and restore | App-side settings are in place; not deployed from here |

Both need the same four things first.

## 0. Before either path

1. **A domain name** you control, e.g. `gabay.yourdomain.com`.
2. **An email provider with SMTP** and a sender on your domain, e.g. Resend, Amazon SES, SendGrid or Postmark. Add the SPF and DKIM DNS records they give you (and DMARC), or verification and reset emails will land in spam. Keep the SMTP URL, e.g. `smtps://resend:API_KEY@smtp.resend.com:465`.
3. **Secrets.** Generate fresh ones, never reuse the dev values:
   ```bash
   openssl rand -base64 33   # AUTH_SECRET
   openssl rand -base64 32   # DATA_ENCRYPTION_KEY
   openssl rand -hex 24      # DB_PASSWORD (Path A)
   ```
   **Store `DATA_ENCRYPTION_KEY` in a password manager as well.** Everyone's data is encrypted with it. Lose it and no backup can ever be read; change it and existing data becomes unreadable.
4. **Google sign-in (optional).** In Google Cloud Console, add `https://YOUR-DOMAIN/api/auth/callback/google` as an authorised redirect URI and publish the consent screen (see `GOOGLE_SIGNIN.md`). Put the client ID and secret in `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`, or leave both empty.

The app checks its settings when it starts. If something is missing or malformed it prints exactly which variable (never the value) and exits, so a bad deploy fails loudly instead of half-working.

---

## A. Oracle Cloud VM (Singapore)

### 1. Create the server
In the Oracle console (region **ap-singapore-1**):

1. **Compute → Instances → Create instance.** Image: **Ubuntu 24.04**. Shape: **VM.Standard.A1.Flex** (Ampere ARM, Always Free), 2 OCPU and 12 GB is plenty. The tiny AMD "Micro" shape has 1 GB of memory, which is too little to build the app.
   - If it says *out of capacity*, try again later or in another availability domain. Always Free resources must be in your **home region**.
2. Add your SSH public key, and note the **public IP**. Make it permanent: **Networking → IP management → Reserved public IPs**, attach one to the instance, so your DNS never goes stale.
3. **Open the web ports.** Two layers both have to allow them:
   - **VCN security list** (Networking → your VCN → Security Lists): add ingress rules for TCP **80**, TCP **443** and UDP **443** from `0.0.0.0/0`. Keep SSH (22) limited to your own IP if you can.
   - **The server's own firewall.** Oracle's Ubuntu images ship with iptables rules that block everything except SSH:
     ```bash
     sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
     sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
     sudo iptables -I INPUT 6 -m state --state NEW -p udp --dport 443 -j ACCEPT
     sudo netfilter-persistent save
     ```
4. **DNS:** an `A` record for your domain pointing at the reserved IP. Wait until `nslookup your-domain` shows it, since Caddy needs it to get the HTTPS certificate.

### 2. Install Docker
```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER      # log out and back in afterwards
```

### 3. Get the code and configure
```bash
sudo mkdir -p /opt/gabay && sudo chown $USER /opt/gabay
git clone https://github.com/lj-torbs/Gabay.git /opt/gabay     # private repo: use a deploy key or token
cd /opt/gabay
cp .env.production.example .env.production
chmod 600 .env.production
nano .env.production        # fill in every value
```
`DOMAIN` and `AUTH_URL` must match, e.g. `gabay.yourdomain.com` and `https://gabay.yourdomain.com`.

### 4. Start it
```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```
The first build takes a few minutes. Order of events: Postgres starts, migrations run once, the app starts only if they succeed, and Caddy fetches the certificate automatically.

Check it:
```bash
docker compose --env-file .env.production -f docker-compose.prod.yml ps
curl https://your-domain/api/health        # {"ok":true}
docker compose --env-file .env.production -f docker-compose.prod.yml logs app   # "environment OK"
```
Only Caddy listens on the internet. The app and database have no published ports.

### 5. Updating
```bash
cd /opt/gabay && git pull
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```
Migrations run automatically on every deploy. Roll back by checking out the previous commit and running the same command (migrations are forward-only; take a backup first when a release changes the schema).

### 6. Backups (do this on day one)
```bash
cd /opt/gabay && ./scripts/backup.sh        # writes backups/gabay-DATE.sql.gz, keeps 14 days
crontab -e
# add:  15 3 * * *  cd /opt/gabay && ./scripts/backup.sh >> backups/backup.log 2>&1
```
A backup on the same disk is not enough. Copy the files off the server too, e.g. to **Oracle Object Storage** (Always Free includes 20 GB) with the OCI CLI or `rclone`. Dumps contain encrypted data, so they are useless without `DATA_ENCRYPTION_KEY`, which is why it lives in your password manager.

Restore (into a running stack):
```bash
gunzip -c backups/gabay-DATE.sql.gz | docker compose --env-file .env.production -f docker-compose.prod.yml exec -T db psql -U gabay -d gabay
```
Restore into an empty database (a fresh server, or after dropping and recreating `gabay`). Practise once on a scratch database so you know it works before you need it.

### 7. Keep an eye on it
- Point an uptime monitor (UptimeRobot, Better Stack) at `https://your-domain/api/health`.
- `sudo apt update && sudo apt upgrade` monthly, and `docker compose pull` + rebuild now and then for base-image fixes.
- Oracle may reclaim Always Free compute that it judges idle for a long stretch. Upgrading the account to Pay As You Go (you stay within the free allowance and aren't charged) avoids that.

---

## B. Vercel + hosted Postgres

1. **Database.** Create a Postgres database in **Singapore** (e.g. Neon `ap-southeast-1`, or Supabase). Use the **pooled** connection string and make sure it ends in `?sslmode=require`.
2. **Migrate it** from your computer (Vercel doesn't run migrations):
   ```bash
   DATABASE_URL="postgres://…?sslmode=require" npm run db:migrate:prod
   ```
   Run this again whenever a release adds a migration, before deploying it.
3. **Import the repo** into Vercel. `vercel.json` already pins the functions to Singapore (`sin1`) to sit next to the database.
4. **Environment variables** (Production only):

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | the pooled string from step 1 |
   | `DB_POOL_MAX` | `3` (each serverless instance keeps its own small pool) |
   | `AUTH_URL` | `https://your-domain` |
   | `AUTH_SECRET`, `DATA_ENCRYPTION_KEY` | generated above |
   | `SMTP_URL`, `EMAIL_FROM` | from your email provider |
   | `TRUST_PROXY` | `1` |
   | `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | optional |

5. **Add your domain** in Vercel and point DNS at it. Use that domain as `AUTH_URL`. Sign-in links and Google redirects are pinned to `AUTH_URL`, so preview deployments on other `*.vercel.app` addresses won't sign in; that is deliberate.
6. Deploy, then open `https://your-domain/api/health`.

Backups are your database provider's job: turn on point-in-time or daily backups, and keep `DATA_ENCRYPTION_KEY` in a password manager.

---

## After the first deploy (either path)

1. Open `/api/health` → `{"ok":true}`.
2. Sign up with a **real inbox**. The confirmation email should arrive in the inbox, not spam, and the link should open on your domain.
3. Sign in, turn on two-factor in **Settings → Account & security**, and save the backup codes.
4. Try "Forgot password" once.
5. Sign in with Google if you enabled it.
6. Take a backup and confirm the file exists.

## Quick reference

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | set for you by Compose on Path A |
| `AUTH_URL` | yes | public `https://` address, no path |
| `AUTH_SECRET` | yes | 32+ characters |
| `DATA_ENCRYPTION_KEY` | yes | base64, exactly 32 bytes; back it up separately |
| `SMTP_URL`, `EMAIL_FROM` | yes | sign-up and reset need email |
| `TRUST_PROXY` | yes behind a proxy | `1` (Compose sets it); otherwise all visitors share one rate-limit bucket |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | optional | both or neither |
| `DB_POOL_MAX` | optional | default 10; use 3 on Vercel |
| `DOMAIN`, `DB_PASSWORD` | Path A only | used by Compose and Caddy |
