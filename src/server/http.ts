import { connection } from "next/server";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { auditLog, users } from "@/db/schema";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public headers?: Record<string, string>
  ) {
    super(message);
  }
}

export function clientIp(req: Request): string {
  // Only believe forwarding headers when a trusted reverse proxy sets them.
  if (process.env.TRUST_PROXY === "1") {
    const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (fwd) return fwd.slice(0, 64);
  }
  return "direct";
}

/**
 * CSRF defence for state-changing JSON endpoints: the Origin must be ours, and the
 * body must be JSON (a cross-site <form> cannot send that without a CORS preflight).
 */
export function assertSameOrigin(req: Request): void {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return;
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  let ok = false;
  if (origin && host) {
    try {
      ok = new URL(origin).host === host;
    } catch {
      ok = false;
    }
  }
  if (!ok) throw new ApiError(403, "Cross-site request blocked.");
  const type = req.headers.get("content-type") ?? "";
  if (method !== "DELETE" && !type.toLowerCase().startsWith("application/json")) {
    throw new ApiError(415, "Expected application/json.");
  }
}

export async function readJson(req: Request, maxBytes = 2_000_000): Promise<unknown> {
  const length = Number(req.headers.get("content-length") ?? "0");
  if (length > maxBytes) throw new ApiError(413, "Request is too large.");
  const text = await req.text();
  if (text.length > maxBytes) throw new ApiError(413, "Request is too large.");
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError(400, "Invalid JSON.");
  }
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  hasPassword: boolean;
  twoFactor: boolean;
}

/** Resolves the signed-in user from the session cookie and re-checks it against the DB. */
export async function requireUser(): Promise<SessionUser> {
  const session = await auth();
  const uid = session?.user?.id;
  const version = session?.tokenVersion;
  if (!uid || typeof version !== "number") throw new ApiError(401, "Please sign in.");
  const [user] = await db.select().from(users).where(eq(users.id, uid)).limit(1);
  // A bumped tokenVersion (password change, "sign out everywhere") kills old sessions.
  if (!user || user.tokenVersion !== version) throw new ApiError(401, "Please sign in.");
  return { id: user.id, email: user.email, name: user.name, hasPassword: !!user.passwordHash, twoFactor: !!user.totpEnabledAt };
}

export async function audit(event: string, req: Request | null, userId?: string | null): Promise<void> {
  try {
    await db.insert(auditLog).values({
      userId: userId ?? null,
      event,
      ip: req ? clientIp(req) : null,
      userAgent: req?.headers.get("user-agent")?.slice(0, 300) ?? null,
    });
  } catch {
    // Auditing must never break the request.
  }
}

type Handler = (req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;

/** Wraps a route handler: origin check, uniform JSON errors, no stack traces leaked. */
export function route(handler: Handler): Handler {
  return async (req, ctx) => {
    // Per-request work: never prerender at build time.
    await connection();
    try {
      assertSameOrigin(req);
      const res = await handler(req, ctx);
      res.headers.set("Cache-Control", "no-store");
      return res;
    } catch (err) {
      if (err instanceof ApiError) {
        return NextResponse.json(
          { error: err.message },
          { status: err.status, headers: { "Cache-Control": "no-store", ...err.headers } }
        );
      }
      console.error("API error:", err);
      return NextResponse.json({ error: "Something went wrong." }, { status: 500, headers: { "Cache-Control": "no-store" } });
    }
  };
}
