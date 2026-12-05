import "server-only";
import { Client } from "minio";
import sharp from "sharp";
import { IMAGE_TOO_BIG, MAX_IMAGE_BYTES } from "./images";

// Photos are kept in MinIO on the server. The database stores only their public
// address, which nginx serves from the bucket. See deploy/SERVER.md.

export type Folder = "avatars" | "receipts" | "products";

function config() {
  const {
    MINIO_ENDPOINT = "127.0.0.1",
    MINIO_PORT = "9000",
    MINIO_USE_SSL,
    MINIO_ACCESS_KEY,
    MINIO_SECRET_KEY,
    MINIO_BUCKET = "ragday27",
    CDN_PUBLIC_URL,
  } = process.env;
  if (!MINIO_ACCESS_KEY || !MINIO_SECRET_KEY || !CDN_PUBLIC_URL) return null;
  return {
    bucket: MINIO_BUCKET,
    base: CDN_PUBLIC_URL.replace(/\/+$/, ""),
    client: new Client({
      endPoint: MINIO_ENDPOINT,
      port: Number(MINIO_PORT),
      useSSL: MINIO_USE_SSL === "true",
      accessKey: MINIO_ACCESS_KEY,
      secretKey: MINIO_SECRET_KEY,
    }),
  };
}

/** The type is read from the file itself. The browser's claim is not trusted. */
function kind(bytes: Buffer) {
  if (bytes.subarray(0, 3).toString("hex") === "ffd8ff") {
    return { ext: "jpg", type: "image/jpeg" };
  }
  if (bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") {
    return { ext: "png", type: "image/png" };
  }
  if (
    bytes.toString("latin1", 0, 4) === "RIFF" &&
    bytes.toString("latin1", 8, 12) === "WEBP"
  ) {
    return { ext: "webp", type: "image/webp" };
  }
  return null;
}

/**
 * Profile pictures show on the homepage, so they are made small before saving.
 * This also turns them upright and drops details such as the place they were
 * taken. Receipts are kept as sent, so the print stays readable.
 */
async function portrait(bytes: Buffer) {
  return sharp(bytes)
    .rotate()
    .resize(1200, 1200, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
}

/** The file picked in a form field, or null when the field was left empty. */
export function pickedFile(data: FormData, key: string) {
  const value = data.get(key);
  return value instanceof File && value.size > 0 ? value : null;
}

export async function uploadImage(
  file: File,
  folder: Folder,
): Promise<{ url: string } | { error: string }> {
  const storage = config();
  if (!storage) return { error: "Photo upload is not set up yet." };
  if (file.size > MAX_IMAGE_BYTES) return { error: IMAGE_TOO_BIG };
  let bytes: Buffer = Buffer.from(await file.arrayBuffer());
  let image = kind(bytes);
  if (!image) return { error: "Only JPG, PNG or WebP photos work." };
  // Product pictures show on the join page, so they are made smaller too.
  if (folder === "avatars" || folder === "products") {
    try {
      bytes = await portrait(bytes);
    } catch (error) {
      console.error("Photo resize failed", error);
      return { error: "That photo can’t be read. Pick another one." };
    }
    image = { ext: "webp", type: "image/webp" };
  }

  const key = `${folder}/${crypto.randomUUID()}.${image.ext}`;
  try {
    await storage.client.putObject(storage.bucket, key, bytes, bytes.length, {
      "Content-Type": image.type,
    });
  } catch (error) {
    console.error("Photo upload failed", error);
    return { error: "The photo could not be saved. Try again." };
  }
  return { url: `${storage.base}/${key}` };
}

/**
 * Removes a photo that no row points at any more. A failure only leaves an
 * unused file behind, so it is logged and not shown. Addresses outside this
 * bucket and folder are ignored.
 */
export async function deleteImage(url: string | null, folder: Folder) {
  const storage = config();
  if (!storage || !url?.startsWith(`${storage.base}/${folder}/`)) return;
  try {
    await storage.client.removeObject(
      storage.bucket,
      url.slice(storage.base.length + 1),
    );
  } catch (error) {
    console.error("Photo delete failed", error);
  }
}
