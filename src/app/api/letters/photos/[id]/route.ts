import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { letterPhotos } from "@/db/schema";
import { decryptJson } from "@/server/crypto";
import { ApiError, requireUser, route } from "@/server/http";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function ids(ctx: { params: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const { id } = await ctx.params;
  if (!UUID.test(id)) throw new ApiError(404, "Photo not found.");
  return { userId: user.id, id };
}

export const GET = route(async (_req, ctx) => {
  const { userId, id } = await ids(ctx);
  const [row] = await db
    .select()
    .from(letterPhotos)
    .where(and(eq(letterPhotos.id, id), eq(letterPhotos.userId, userId)));
  if (!row) throw new ApiError(404, "Photo not found.");
  const jpeg = Buffer.from(decryptJson<string>(row.payload, `${userId}:photo:${id}`), "base64");
  return new NextResponse(new Uint8Array(jpeg), { headers: { "Content-Type": "image/jpeg" } });
});

export const DELETE = route(async (_req, ctx) => {
  const { userId, id } = await ids(ctx);
  await db.delete(letterPhotos).where(and(eq(letterPhotos.id, id), eq(letterPhotos.userId, userId)));
  return NextResponse.json({ ok: true });
});
