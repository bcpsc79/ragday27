import { Readable } from "node:stream";
import { seesAll, viewer } from "@/lib/gallery";
import { readPrivate } from "@/lib/storage";

// Girls-only photos. Every request is checked, so a copied link opens nothing
// for anyone else.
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
  if (!seesAll(await viewer())) return missing;
  const file = await readPrivate(kind, name);
  if (!file) return missing;
  return new Response(Readable.toWeb(file) as ReadableStream, {
    headers: {
      "Content-Type": "image/avif",
      // Kept only by this browser. A file never changes under the same name.
      "Cache-Control": "private, max-age=604800, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
