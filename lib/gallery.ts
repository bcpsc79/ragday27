import { photoRange } from "@/lib/gallery-shared";
import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import type { OwnPhoto, Photo } from "./gallery-shared";
import { deleteImage, uploadPhoto } from "./storage";
import { currentStudentId } from "./student";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";

/** A visitor's random id, so their heart counts once and can be taken back. */
export async function guest(create = false): Promise<string | null> {
  const jar = await cookies();
  let id = jar.get("rd_guest")?.value;
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) {
    if (!create) return null;
    id = crypto.randomUUID();
    jar.set("rd_guest", id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
    });
  }
  return `guest:${id}`;
}

export type Viewer = {
  /** Value stored as the owner of a reaction or report. */
  person: string;
  admin: boolean;
  /** Every owner value that is this person: staff may also be a student. */
  ids: string[];
  /** Set for a logged in student, the only people who can upload. */
  student: {
    person: string;
    name: string;
    /** Whether their uploads wait for an admin. */
    reviewed: boolean;
    girl: boolean;
  } | null;
};

/** Girls-only photos are for logged in girls and admins. */
export const seesAll = (who: Viewer | null) => Boolean(who?.admin || who?.student?.girl);

export async function studentUploader(): Promise<Viewer["student"]> {
  const studentId = await currentStudentId();
  if (!studentId) return null;
  const { data, error } = await createAdminClient()
    .from("registrations")
    .select("full_name, gender, payment_status")
    .eq("student_id", studentId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data || data.payment_status === "rejected") return null;
  return {
    person: `student:${studentId}`,
    name: data.full_name,
    // Girls' photos show at once. Boys', and anyone with no gender on record,
    // wait for an admin.
    reviewed: data.gender !== "girl",
    girl: data.gender === "girl",
  };
}

async function staff() {
  const supabase = await createClient();
  const claims = await supabase.auth
    .getClaims()
    .then((r) => r.data?.claims)
    .catch(() => undefined);
  if (!claims?.sub) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", claims.sub)
    .eq("active", true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? { person: `staff:${claims.sub}`, admin: data.role === "admin" } : null;
}

/** A logged in student or team member. Null for a visitor, who can only look. */
export async function viewer(): Promise<Viewer | null> {
  const [team, pupil] = await Promise.all([staff(), studentUploader()]);
  const person = pupil?.person ?? team?.person;
  if (!person) return null;
  return {
    person,
    admin: team?.admin ?? false,
    ids: [team?.person, pupil?.person].filter((id): id is string => Boolean(id)),
    student: pupil,
  };
}

/** False until the gallery tables exist, so a deploy that comes first still works. */
export async function galleryReady() {
  const { error } = await createAdminClient().from("gallery_photos").select("id").limit(1);
  if (!error) return true;
  if (error.code === "PGRST205" || error.code === "42P01") return false;
  throw new Error(error.message);
}

export const PAGE = 40;

// The studio's photos are added under a staff account, which students' never
// are. They show in their own folder only, not among everyone's mixed photos.
const STUDIO = "staff:%";

const COLUMNS =
  "id, url, thumb_url, width, height, caption, owner, owner_name, created_at, album:gallery_albums(id, name), gallery_reactions(emoji, person)";

type Row = {
  id: string;
  url: string;
  thumb_url: string;
  width: number;
  height: number;
  caption: string;
  owner: string;
  owner_name: string;
  created_at: string;
  album: { id: string; name: string } | null;
  gallery_reactions: { emoji: string; person: string }[];
};

function shape(row: Row, who: Viewer | null, visitor: string | null): Photo {
  const reactions: Record<string, number> = {};
  const mine: string[] = [];
  for (const r of row.gallery_reactions) {
    reactions[r.emoji] = (reactions[r.emoji] ?? 0) + 1;
    if (r.person === (who?.person ?? visitor)) mine.push(r.emoji);
  }
  const own = who?.ids.includes(row.owner) ?? false;
  return {
    id: row.id,
    url: row.url,
    thumb: row.thumb_url,
    width: row.width,
    height: row.height,
    caption: row.caption,
    album: row.album,
    createdAt: row.created_at,
    reactions,
    mine,
    // Visitors never learn who uploaded a photo.
    uploader: own ? "You" : who?.admin ? row.owner_name : null,
  };
}

/**
 * Live photos, each folder's together and the folder with the newest photo
 * first. `offset` is how many are already loaded.
 */
export async function livePhotos(
  who: Viewer | null,
  { album, offset = 0, girlsOnly }: { album?: string; offset?: number; girlsOnly?: boolean } = {},
): Promise<Photo[]> {
  let query = createAdminClient()
    .from("gallery_feed")
    .select(COLUMNS)
    .order("album_latest", { ascending: false })
    .order("album_id")
    .order("created_at", { ascending: false })
    .order("id")
    .range(offset, offset + PAGE - 1);
  query = album ? query.eq("album_id", album) : query.not("owner", "like", STUDIO);
  if (girlsOnly) query = query.eq("audience", "girls");
  if (!seesAll(who)) query = query.eq("audience", "all");
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const visitor = who ? null : await guest();
  return (data as unknown as Row[]).map((row) => shape(row, who, visitor));
}

/**
 * Live photos from every folder, mixed. The seed fixes the order, so the next
 * page carries on from the last one even if photos were added in between.
 */
export async function shuffledPhotos(who: Viewer | null, seed: number, offset = 0): Promise<Photo[]> {
  const db = createAdminClient();
  const ids: string[] = [];
  // The database may cap how many rows one request returns.
  for (let total = 1; ids.length < total; ) {
    let query = db
      .from("gallery_photos")
      .select("id", { count: "exact" })
      .eq("status", "live")
      .not("owner", "like", STUDIO);
    if (!seesAll(who)) query = query.eq("audience", "all");
    const { data, count, error } = await query
      .order("id")
      .range(ids.length, ids.length + 999);
    if (error) throw new Error(error.message);
    if (!data.length) break;
    ids.push(...data.map((row) => row.id as string));
    total = count ?? 0;
  }
  const page = ids
    .map((id) => ({ id, rank: createHash("md5").update(`${seed}:${id}`).digest("hex") }))
    .sort((a, b) => (a.rank < b.rank ? -1 : 1))
    .slice(offset, offset + PAGE)
    .map((p) => p.id);
  if (!page.length) return [];

  const { data, error } = await db
    .from("gallery_photos")
    .select(COLUMNS)
    .eq("status", "live")
    .in("id", page);
  if (error) throw new Error(error.message);
  const visitor = who ? null : await guest();
  return (data as unknown as Row[])
    .sort((a, b) => page.indexOf(a.id) - page.indexOf(b.id))
    .map((row) => shape(row, who, visitor));
}

export type Uploaded = { ok: true; waiting: boolean } | { ok: false; message: string };

/** Saves a logged in student's photo into their folder. */
export async function addUpload(file: File): Promise<Uploaded> {
  const who = await studentUploader();
  if (!who) return { ok: false, message: "Log in with your roll and ID number to add photos." };
  const saved = await uploadPhoto(file);
  if ("error" in saved) return { ok: false, message: saved.error as string };

  const { error } = await createAdminClient().rpc("gallery_add", {
    p_owner: who.person,
    p_owner_name: who.name,
    p_status: who.reviewed ? "pending" : "live",
    // The database picks the folder: each student has one, named after them.
    p_album: "",
    p_url: saved.url,
    p_thumb_url: saved.thumbUrl,
    p_width: saved.width,
    p_height: saved.height,
    p_bytes: saved.bytes,
  });
  if (error) {
    await Promise.all([deleteImage(saved.url, "gallery"), deleteImage(saved.thumbUrl, "thumbs")]);
    console.error("Gallery save failed", error.message);
    return { ok: false, message: "The photo could not be saved. Try again." };
  }
  return { ok: true, waiting: who.reviewed };
}

/** Everything a student has uploaded, newest first. */
export async function ownPhotos(person: string): Promise<OwnPhoto[]> {
  const { data, error } = await createAdminClient()
    .from("gallery_photos")
    .select("id, url, thumb:thumb_url, caption, status")
    .eq("owner", person)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data as OwnPhoto[];
}

/** One live photo, for a shared link. */
export async function livePhoto(who: Viewer | null, ref: string): Promise<Photo | null> {
  const range = photoRange(ref);
  if (!range) return null;
  let query = createAdminClient()
    .from("gallery_photos")
    .select(COLUMNS)
    .eq("status", "live")
    .gte("id", range[0])
    .lte("id", range[1]);
  if (!seesAll(who)) query = query.eq("audience", "all");
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(error.message);
  return data ? shape(data as unknown as Row, who, who ? null : await guest()) : null;
}
