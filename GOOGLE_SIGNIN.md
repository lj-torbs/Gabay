# Google sign-in setup (local)

The code is in place (Auth.js v5, `src/auth.ts`). It only needs Google credentials.

## 1. Create the credentials (Google Cloud Console)
1. Open https://console.cloud.google.com and create or pick a project.
2. **APIs & Services → OAuth consent screen**: choose **External**, add app name "Gabay", your support email and developer email. Keep it in **Testing** and add your own Google account under **Test users**.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**, type **Web application**.
   - Authorised JavaScript origin: `http://localhost:3000`
   - Authorised redirect URI: `http://localhost:3000/api/auth/callback/google`
4. Copy the **Client ID** and **Client secret**.

## 2. Add them to `.env.local` (in this folder, already created with `AUTH_SECRET`)
```
AUTH_GOOGLE_ID=your-client-id.apps.googleusercontent.com
AUTH_GOOGLE_SECRET=your-client-secret
```
Never commit this file (`.env*` is git-ignored) and never share the secret.

## 3. Restart the dev server
Environment files are read at start-up, so stop and restart `npm run dev`.
Then open http://localhost:3000/auth and use **Continue with Google**.

## Going live later
Add your public URL as a second JavaScript origin and redirect URI (`https://your-domain/api/auth/callback/google`),
set `AUTH_URL` to that domain, set the same three variables on the host, and move the consent screen to **In production**.

## What it does / does not do
- Signing in with Google creates the same local Gabay session as the email form (name and email fill your profile).
- Gabay data still lives in this browser's localStorage, so Google sign-in identifies you but does not sync data between devices.
