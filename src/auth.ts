import NextAuth, { CredentialsSignin, type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { authConfig } from "@/auth.config";
import { fakeVerify, verifyPassword } from "@/server/crypto";
import { clearRateLimit, rateLimit } from "@/server/rate-limit";
import { audit, clientIp } from "@/server/http";

declare module "next-auth" {
  interface Session {
    tokenVersion?: number;
    user: { id: string } & DefaultSession["user"];
  }
}
declare module "@auth/core/jwt" {
  interface JWT {
    uid?: string;
    tv?: number;
  }
}

/** Right password, but the email address hasn't been confirmed yet. */
class EmailNotVerified extends CredentialsSignin {
  code = "email_not_verified";
}

const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(128),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Google,
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw, request) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;
        const ip = clientIp(request);

        // Throttle by account and by address so neither guessing one account
        // nor spraying many accounts gets far.
        const byEmail = await rateLimit(`login:email:${email}`, 10, 15 * 60);
        const byIp = await rateLimit(`login:ip:${ip}`, 40, 15 * 60);
        if (!byEmail.ok || !byIp.ok) {
          await audit("login.throttled", request);
          return null;
        }

        const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
        if (!user || !user.passwordHash) {
          await fakeVerify(password);
          await audit("login.failed.unknown", request);
          return null;
        }
        if (user.lockedUntil && user.lockedUntil > new Date()) {
          await fakeVerify(password);
          await audit("login.locked", request, user.id);
          return null;
        }

        const ok = await verifyPassword(password, user.passwordHash);
        if (!ok) {
          const failures = user.failedLogins + 1;
          const lock = failures >= MAX_FAILURES;
          await db
            .update(users)
            .set({
              failedLogins: lock ? 0 : failures,
              lockedUntil: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000) : user.lockedUntil,
            })
            .where(eq(users.id, user.id));
          await audit(lock ? "login.lockout" : "login.failed", request, user.id);
          return null;
        }

        await db.update(users).set({ failedLogins: 0, lockedUntil: null }).where(eq(users.id, user.id));
        await clearRateLimit(`login:email:${email}`);
        // Only reached with the correct password, so this tells nobody else anything.
        if (!user.emailVerifiedAt) {
          await audit("login.unverified", request, user.id);
          throw new EmailNotVerified();
        }
        await audit("login.success", request, user.id);
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;
      // Only accept Google identities whose email Google has verified.
      return profile?.email_verified === true && typeof profile.email === "string";
    },
    async jwt({ token, user, account, profile }) {
      if (account?.provider === "google" && profile?.email && profile.sub) {
        const email = profile.email.toLowerCase();
        const name = (profile.name as string | undefined) || email.split("@")[0];
        let [row] = await db.select().from(users).where(eq(users.googleSub, profile.sub)).limit(1);
        if (!row) {
          const [byEmail] = await db.select().from(users).where(eq(users.email, email)).limit(1);
          if (byEmail) {
            // Google has verified this address. If the password account was never
            // confirmed, its password may have been set by someone else, so drop it.
            // A confirmed account keeps its password and simply gains Google sign-in.
            const dropPassword = !byEmail.emailVerifiedAt && Boolean(byEmail.passwordHash);
            const [linked] = await db
              .update(users)
              .set({
                googleSub: profile.sub,
                emailVerifiedAt: byEmail.emailVerifiedAt ?? new Date(),
                passwordHash: dropPassword ? null : byEmail.passwordHash,
                tokenVersion: dropPassword ? byEmail.tokenVersion + 1 : byEmail.tokenVersion,
                updatedAt: new Date(),
              })
              .where(and(eq(users.id, byEmail.id)))
              .returning();
            row = linked;
            await audit(dropPassword ? "google.linked.password-cleared" : "google.linked", null, row.id);
          } else {
            [row] = await db
              .insert(users)
              .values({ email, name, googleSub: profile.sub, emailVerifiedAt: new Date() })
              .returning();
            await audit("google.signup", null, row.id);
          }
        } else {
          await audit("google.login", null, row.id);
        }
        token.uid = row.id;
        token.tv = row.tokenVersion;
      } else if (user?.id) {
        const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
        token.uid = user.id;
        token.tv = row?.tokenVersion ?? 0;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.uid) session.user.id = token.uid;
      session.tokenVersion = token.tv;
      return session;
    },
  },
});
