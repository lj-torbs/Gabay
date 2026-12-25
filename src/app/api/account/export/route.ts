import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { letterPhotos, userData } from "@/db/schema";
import { decryptJson } from "@/server/crypto";
import { audit, requireUser, route } from "@/server/http";

/** Everything we hold for the signed-in user, as a downloadable JSON file. */
export const GET = route(async (req) => {
  const user = await requireUser();
  const rows = await db.select().from(userData).where(eq(userData.userId, user.id));
  const modules: Record<string, unknown> = {};
  for (const row of rows) modules[row.module] = decryptJson(row.payload, `${user.id}:${row.module}`);
  await audit("data.export", req, user.id);
  const head = JSON.stringify({ exportedAt: new Date().toISOString(), account: { email: user.email, name: user.name }, modules }, null, 2);
  const ids = await db.select({ id: letterPhotos.id }).from(letterPhotos).where(eq(letterPhotos.userId, user.id));
  // Streamed one photo at a time: with photos the file can exceed a single response's limit.
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (s: string) => controller.enqueue(new TextEncoder().encode(s));
      send(`${head.slice(0, head.lastIndexOf("}")).trimEnd()},\n  "letterPhotos": {`);
      for (const [i, { id }] of ids.entries()) {
        const [row] = await db.select().from(letterPhotos).where(eq(letterPhotos.id, id));
        if (!row) continue;
        send(`${i ? "," : ""}\n    "${id}": "data:image/jpeg;base64,${decryptJson<string>(row.payload, `${user.id}:photo:${id}`)}"`);
      }
      send("\n  }\n}\n");
      controller.close();
    },
  });
  return new NextResponse(
    stream,
    { headers: { "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="gabay-export.json"' } }
  );
});
