import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

// Pages anyone may open. Everything else needs a valid session cookie.
const PUBLIC_PAGES = new Set(["/auth"]);
// Landing pages for email links. Open to everyone, signed in or not.
const EMAIL_LINK_PAGES = new Set(["/auth/verify", "/auth/reset"]);

export default auth((req) => {
  const { pathname } = req.nextUrl;
  if (EMAIL_LINK_PAGES.has(pathname)) return NextResponse.next();
  if (PUBLIC_PAGES.has(pathname)) {
    // Already signed in? No reason to show the sign-in page.
    if (req.auth) return NextResponse.redirect(new URL("/", req.nextUrl));
    return NextResponse.next();
  }
  if (!req.auth) {
    const url = new URL("/auth", req.nextUrl);
    if (pathname !== "/") url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
});

export const config = {
  // API routes do their own auth and return JSON 401s rather than redirects.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|woff2?)$).*)"],
};
