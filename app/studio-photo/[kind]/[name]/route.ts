import { createHash } from "node:crypto";
import { Readable } from "node:stream";
import sharp from "sharp";
import { seesAll, viewer } from "@/lib/gallery";
import { readPrivate } from "@/lib/storage";
import { markFor } from "@/lib/watermark";

// Girls-only photos. Every request is checked, so a copied link opens nothing
// for anyone else, and each viewer's full-size copy carries their own code.
// Previews are not marked: a page of them took too long.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ kind: string; name: string }> },
) {
  const { kind, name } = await params;
  const missing = new Response("Not found", {
    status: 404,
    headers: { "Cache-Control": "no-store" },
  });
  if ((kind !== "gallery" && kind !== "thumbs") || !/^[0-9a-f-]{36}\.avif$/.test(name)) {
    return missing;
  }
  const who = await viewer();
  if (!who || !seesAll(who)) return missing;

  // The browser may keep a copy but has to ask before every use, so it stops
  // showing the photo once this person logs out.
  // Downloads ask for JPEG, which every phone can open.
  const jpeg = new URL(request.url).searchParams.get("as") === "jpg";
  const tag = `"${createHash("sha256").update(`${who.person} ${kind} ${name} ${jpeg}`).digest("hex").slice(0, 32)}"`;
  const headers = {
    "Content-Type": jpeg ? "image/jpeg" : "image/avif",
    "Cache-Control": "private, no-cache",
    ETag: tag,
    "X-Content-Type-Options": "nosniff",
  };
  if (request.headers.get("if-none-match")?.includes(tag)) {
    return new Response(null, { status: 304, headers });
  }

  const file = await readPrivate(kind, name);
  if (!file) return missing;
  if (kind === "thumbs") {
    if (jpeg) return missing;
    return new Response(Readable.toWeb(file) as ReadableStream, { headers });
  }
  try {
    const marked = await markFor(who, name, file);
    if (!jpeg) return new Response(marked, { headers });
    // The mark survives the change of format.
    const copy = await sharp(Buffer.from(marked)).jpeg({ quality: 90 }).toBuffer();
    return new Response(new Uint8Array(copy), { headers });
  } catch (error) {
    console.error("studio-photo: could not mark", error);
    return new Response("Try again shortly", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
