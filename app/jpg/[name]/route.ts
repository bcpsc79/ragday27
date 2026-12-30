import { buffer } from "node:stream/consumers";
import sharp from "sharp";
import { readPublic } from "@/lib/storage";

// A public photo as JPEG, for downloading: many phones cannot open AVIF.
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const match = /^([0-9a-f-]{36})\.jpg$/.exec((await params).name);
  const file = match && (await readPublic(`${match[1]}.avif`));
  if (!file) {
    return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const jpeg = await sharp(await buffer(file)).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    // A day, so a photo that is taken down stops being handed out.
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400" },
  });
}
