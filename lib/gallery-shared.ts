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
