import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { count, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { letterPhotos } from "@/db/schema";
import { encryptJson } from "@/server/crypto";
import { ApiError, readJson, requireUser, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";

const MAX_PHOTOS = 500;
const MAX_CHARS = 1_600_000; // about 1.2 MB of JPEG
const body = z.object({ dataUrl: z.string().max(MAX_CHARS) });
const PREFIX = "data:image/jpeg;base64,";

export const POST = route(async (req) => {
  const user = await requireUser();
  const limit = await rateLimit(`photo:user:${user.id}`, 60, 60);
  if (!limit.ok) {
    throw new ApiError(429, "Uploading too fast. Wait a moment.", { "Retry-After": String(limit.retryAfterSeconds) });
  }

  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success || !parsed.data.dataUrl.startsWith(PREFIX)) throw new ApiError(422, "That photo couldn't be read.");
  const base64 = parsed.data.dataUrl.slice(PREFIX.length);
  const head = Buffer.from(base64.slice(0, 8), "base64");
  if (head[0] !== 0xff || head[1] !== 0xd8) throw new ApiError(422, "Only photos can be uploaded.");

  const [{ n }] = await db.select({ n: count() }).from(letterPhotos).where(eq(letterPhotos.userId, user.id));
  if (n >= MAX_PHOTOS) throw new ApiError(409, `You've reached ${MAX_PHOTOS} photos.`);

  const id = randomUUID();
  await db.insert(letterPhotos).values({ id, userId: user.id, payload: encryptJson(base64, `${user.id}:photo:${id}`) });
  return NextResponse.json({ id });
});

/** Removes every photo (used by "clear all data"). */
export const DELETE = route(async () => {
  const user = await requireUser();
  await db.delete(letterPhotos).where(eq(letterPhotos.userId, user.id));
  return NextResponse.json({ ok: true });
});
