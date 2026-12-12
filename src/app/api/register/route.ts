import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword } from "@/server/crypto";
import { ApiError, audit, clientIp, readJson, route } from "@/server/http";
import { passwordProblem } from "@/server/password-policy";
import { rateLimit } from "@/server/rate-limit";

const bodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().max(128),
});

export const POST = route(async (req) => {
  const limit = await rateLimit(`register:ip:${clientIp(req)}`, 10, 60 * 60);
  if (!limit.ok) {
    throw new ApiError(429, "Too many sign-up attempts. Try again later.", {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }
  const parsed = bodySchema.safeParse(await readJson(req, 10_000));
  if (!parsed.success) throw new ApiError(400, "Enter a name, a valid email and a password.");
  const { name, email, password } = parsed.data;
  const problem = passwordProblem(password, email);
  if (problem) throw new ApiError(400, problem);

  const passwordHash = await hashPassword(password);
  const inserted = await db
    .insert(users)
    .values({ email, name, passwordHash })
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id });
  if (inserted.length === 0) {
    // Same status and shape either way is not possible without email verification;
    // keep the message neutral at least.
    await audit("register.duplicate", req);
    throw new ApiError(409, "An account with this email may already exist. Try signing in.");
  }
  await audit("register.success", req, inserted[0].id);
  return NextResponse.json({ ok: true }, { status: 201 });
});
