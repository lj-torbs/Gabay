/** Browser helpers for letter photos. */
export const photoUrl = (id: string) => `/api/letters/photos/${id}`;

/** Shrinks a picked image to a JPEG small enough to store (also drops EXIF, so no location data). */
async function toJpegDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  let edge = 1600;
  let quality = 0.82;
  for (;;) {
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser can't process photos.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/jpeg", quality);
    if (url.length <= 1_400_000 || edge <= 600) return url;
    edge = Math.round(edge * 0.8);
    quality = Math.max(0.6, quality - 0.06);
  }
}

export async function uploadPhoto(file: File): Promise<string> {
  let dataUrl: string;
  try {
    dataUrl = await toJpegDataUrl(file);
  } catch {
    throw new Error(`"${file.name}" isn't a photo this browser can read.`);
  }
  const res = await fetch("/api/letters/photos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dataUrl }),
  });
  const json = (await res.json().catch(() => null)) as { id?: string; error?: string } | null;
  if (!res.ok || !json?.id) throw new Error(json?.error ?? "The upload failed. Check your connection.");
  return json.id;
}

export function deletePhoto(id?: string): void {
  // Best effort: a failure only leaves an unused photo behind.
  void fetch(id ? photoUrl(id) : "/api/letters/photos", { method: "DELETE" }).catch(() => {});
}
