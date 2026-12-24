// Shapes and rules used by both the gallery pages and the server.

export const REACTIONS = ["❤️", "😂", "😮", "🔥"] as const;

export type Photo = {
  id: string;
  url: string;
  thumb: string;
  width: number;
  height: number;
  album: { id: string; name: string } | null;
  createdAt: string;
  reactions: Record<string, number>;
  mine: string[];
  /** Filled in only for the uploader ("You") and admins. */
  uploader: string | null;
  canDelete: boolean;
  /** A sample picture, not an upload: nothing to react to or remove. */
  demo?: boolean;
};

export type Album = { id: string; name: string; photos: number; cover: string };
