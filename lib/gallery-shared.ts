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
