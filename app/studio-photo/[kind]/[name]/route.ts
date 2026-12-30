import { seesAll, viewer } from "@/lib/gallery";
import { readPrivate } from "@/lib/storage";
import { markFor } from "@/lib/watermark";

// Girls-only photos. Every request is checked, so a copied link opens nothing
// for anyone else, and each viewer gets a copy that carries their own code.
export async function GET(
  _request: Request,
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
  const file = await readPrivate(kind, name);
  if (!file) return missing;
  let marked: ArrayBuffer;
  try {
    marked = await markFor(who, kind, name, file);
  } catch (error) {
    console.error("studio-photo: could not mark", error);
    return new Response("Try again shortly", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
  return new Response(marked, {
    headers: {
      "Content-Type": "image/avif",
      // Kept only by this browser. A file never changes under the same name.
      "Cache-Control": "private, max-age=604800, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
