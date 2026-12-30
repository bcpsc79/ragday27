// Shapes and rules used by both the gallery pages and the server.

/** How a like is stored in the database. It is drawn as a heart, never as this. */
export const HEART = "❤️";

export type Photo = {
  id: string;
  url: string;
  thumb: string;
  width: number;
  height: number;
  /** A few words from the uploader. */
  caption: string;
  album: { id: string; name: string } | null;
  createdAt: string;
  reactions: Record<string, number>;
  mine: string[];
  /** Filled in only for the uploader ("You") and admins. */
  uploader: string | null;
  /** A sample picture, not an upload: nothing to react to or remove. */
  demo?: boolean;
};

/** A photo as its uploader sees it, waiting ones included. */
export type OwnPhoto = {
  id: string;
  url: string;
  thumb: string;
  caption: string;
  status: "pending" | "live" | "hidden";
};

/** All photos mixed, all photos folder by folder, the folder covers, or one folder. */
export type GalleryView = "shuffled" | "one-by-one" | "albums" | "album";

export type Album = { id: string; name: string; photos: number; cover: string };

/** An album's name as it appears in its address. Names are unique. */
export const albumSlug = (name: string) =>
  name
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

/** An album's address. The ID stands in where the name cannot. */
export function albumPath(album: { id: string; name: string } | null) {
  if (!album) return "/gallery";
  const slug = albumSlug(album.name);
  return `/gallery/${!slug || slug === "upload" ? album.id : slug}`;
}

/** The JPEG copy of a full-size photo, for downloading. */
export const downloadUrl = (url: string) =>
  url.includes("/studio-photo/")
    ? `${url}?as=jpg`
    : url.replace(/\/media\/gallery\/([0-9a-f-]{36})\.avif$/, "/jpg/$1.jpg");

/** A photo's own address: its album's, then six characters of its ID. */
export const photoPath = (photo: { id: string; album: { id: string; name: string } | null }) =>
  `${albumPath(photo.album)}/p/${photo.id.slice(0, 6)}`;

/** The short code in a photo's address, or null on any other page. */
export const photoCode = (path: string) => /\/p\/([0-9a-f]{6})$/.exec(path)?.[1] ?? null;

/** The lowest and highest ID that a link's code or full ID can mean, or null. */
export function photoRange(ref: string): [string, string] | null {
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ref)) return [ref, ref];
  if (!/^[0-9a-f]{6}$/.test(ref)) return null;
  return [`${ref}00-0000-0000-0000-000000000000`, `${ref}ff-ffff-ffff-ffff-ffffffffffff`];
}
