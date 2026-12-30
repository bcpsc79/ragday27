import "server-only";
import { statfs } from "node:fs/promises";
import { Client } from "minio";
import sharp from "sharp";
import { IMAGE_TOO_BIG, MAX_IMAGE_BYTES } from "./images";

// Photo work is the heaviest thing this small app does, so memory is kept low:
// one thread per photo, nothing cached, and one photo at a time (see inTurn).
sharp.cache(false);
sharp.concurrency(1);

let lastJob: Promise<unknown> = Promise.resolve();

/** Runs photo jobs one after another, however many people upload at once. */
function inTurn<T>(job: () => Promise<T>): Promise<T> {
  const result = lastJob.then(job);
  lastJob = result.catch(() => {});
  return result;
}

// Photos are kept in MinIO on the server. The database stores only their public
// address, which nginx serves from the bucket. See deploy/SERVER.md.

export type Folder = "avatars" | "receipts" | "products" | "gallery" | "thumbs";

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
      const original = bytes;
      bytes = await inTurn(() => portrait(original));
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
  if (!storage || !url) return;
  let key: string;
  if (url.startsWith(`${storage.base}/${folder}/`)) key = url.slice(storage.base.length + 1);
  else {
    // Girls-only photos have an address on this app and are kept under girls/.
    const [, name] = url.match(new RegExp(`/studio-photo/${folder}/([0-9a-f-]{36}\\.avif)$`)) ?? [];
    if (!name) return;
    key = `girls/${folder}/${name}`;
  }
  try {
    await storage.client.removeObject(storage.bucket, key);
  } catch (error) {
    console.error("Photo delete failed", error);
  }
}

/**
 * A gallery photo is saved twice, as AVIF: a large copy for viewing and a small
 * one for the grid. AVIF keeps detail at a fraction of the size. Both are turned upright and lose details such as where they were
 * taken.
 */
// The disk is shared with other sites, and a full one stops them too. Photos have
// no limit of their own; uploads only pause when this little space is left.
const KEEP_FREE = 10 * 1024 ** 3;

export async function uploadPhoto(file: File) {
  const storage = config();
  if (!storage) return { error: "Photo upload is not set up yet." };
  if (file.size > MAX_IMAGE_BYTES) return { error: IMAGE_TOO_BIG };
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!kind(bytes)) return { error: "Only JPG, PNG or WebP photos work." };
  const disk = await statfs(process.cwd());
  if (disk.bavail * disk.bsize < KEEP_FREE) {
    return { error: "The server is almost full. Tell an admin." };
  }

  const resize = (edge: number, quality: number) =>
    sharp(bytes)
      .rotate()
      .resize(edge, edge, { fit: "inside", withoutEnlargement: true })
      // A low effort keeps the one processor free; files are only a bit bigger.
      .avif({ quality, effort: 2 })
      .toBuffer({ resolveWithObject: true });

  let full, thumb;
  try {
    [full, thumb] = await inTurn(async () => [
      await resize(2560, 65),
      await resize(1200, 60),
    ]);
  } catch (error) {
    console.error("Photo resize failed", error);
    return { error: "That photo can’t be read. Pick another one." };
  }

  const name = `${crypto.randomUUID()}.avif`;
  const url = `${storage.base}/gallery/${name}`;
  const thumbUrl = `${storage.base}/thumbs/${name}`;
  try {
    for (const [folder, data] of [["gallery", full.data], ["thumbs", thumb.data]] as const) {
      await storage.client.putObject(storage.bucket, `${folder}/${name}`, data, data.length, {
        "Content-Type": "image/avif",
      });
    }
  } catch (error) {
    console.error("Photo upload failed", error);
    await Promise.all([deleteImage(url, "gallery"), deleteImage(thumbUrl, "thumbs")]);
    return { error: "The photo could not be saved. Try again." };
  }
  return {
    url,
    thumbUrl,
    width: full.info.width,
    height: full.info.height,
    bytes: full.data.length + thumb.data.length,
  };
}

async function read(key: string) {
  const storage = config();
  if (!storage) return null;
  try {
    return await storage.client.getObject(storage.bucket, key);
  } catch (error) {
    if ((error as { code?: string }).code === "NoSuchKey") return null;
    throw error;
  }
}

/** A girls-only file, or null. The caller checks who is asking. */
export const readPrivate = (folder: "gallery" | "thumbs", name: string) => read(`girls/${folder}/${name}`);

/** A photo that anyone may see, or null. */
export const readPublic = (name: string) => read(`gallery/${name}`);
