import type { NextAuthConfig } from "next-auth";

/** Settings shared by the full auth setup and the proxy. Imports nothing server-heavy. */
export const authConfig = {
  providers: [],
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
  pages: { signIn: "/auth" },
  // The request URL is pinned to AUTH_URL (next-auth rewrites it), so a spoofed Host
  // header can't redirect the OAuth flow elsewhere. Always set AUTH_URL in production.
  trustHost: true,
} satisfies NextAuthConfig;
