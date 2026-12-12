import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

// Pages anyone may open. Everything else needs a valid session cookie.
const PUBLIC_PAGES = new Set(["/auth"]);

export default auth((req) => {
  const { pathname } = req.nextUrl;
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
