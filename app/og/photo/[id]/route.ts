import sharp from "sharp";
import { previewPhoto } from "@/lib/gallery-preview";

// The picture that chat apps show under a shared link. They cannot read AVIF,
// so it is served as JPEG.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const photo = await previewPhoto((await params).id);
  const source = photo && (await fetch(photo.thumb_url, { cache: "no-store" }));
  if (!source?.ok) {
    return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const jpeg = await sharp(Buffer.from(await source.arrayBuffer()))
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(jpeg), {
    // Short, so a photo that is taken down stops being handed out.
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600" },
  });
}
