import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { userData } from "@/db/schema";
import { encryptJson } from "@/server/crypto";
import { ApiError, readJson, requireUser, route } from "@/server/http";
import { isModuleName, MODULE_SCHEMAS } from "@/server/modules";
import { rateLimit } from "@/server/rate-limit";

const envelope = z.object({ data: z.unknown(), revision: z.number().int().min(0) });

/**
 * Replace one module's document. The caller must quote the revision it last saw
 * (0 for a module that doesn't exist yet); a stale revision gets 409 so two tabs
 * or devices can't silently overwrite each other.
 */
export const PUT = route(async (req, ctx) => {
  const user = await requireUser();
  const { module } = await ctx.params;
  if (!isModuleName(module)) throw new ApiError(404, "Unknown module.");

  const limit = await rateLimit(`write:user:${user.id}`, 300, 60);
  if (!limit.ok) {
    throw new ApiError(429, "Saving too fast. Slow down a moment.", {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }

  const body = envelope.safeParse(await readJson(req));
  if (!body.success) throw new ApiError(400, "Invalid request.");
  const checked = MODULE_SCHEMAS[module].safeParse(body.data.data);
  if (!checked.success) throw new ApiError(422, "That data didn't pass validation.");

  const payload = encryptJson(checked.data, `${user.id}:${module}`);
  const { revision } = body.data;

  if (revision === 0) {
    const inserted = await db
      .insert(userData)
      .values({ userId: user.id, module, payload, revision: 1 })
      .onConflictDoNothing()
      .returning({ revision: userData.revision });
    if (inserted.length === 0) throw new ApiError(409, "Out of date. Reload to get the latest.");
    return NextResponse.json({ revision: 1 });
  }

  const updated = await db
    .update(userData)
    .set({ payload, revision: revision + 1, updatedAt: new Date() })
    .where(and(eq(userData.userId, user.id), eq(userData.module, module), eq(userData.revision, revision)))
    .returning({ revision: userData.revision });
  if (updated.length === 0) throw new ApiError(409, "Out of date. Reload to get the latest.");
  return NextResponse.json({ revision: updated[0].revision });
});
