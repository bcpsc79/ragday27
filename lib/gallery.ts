import "server-only";
import type { Photo } from "./gallery-shared";
import { currentStudentId } from "./student";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";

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
  } | null;
};

async function student(): Promise<Viewer["student"]> {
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
    // Boys' photos show at once. Girls', and anyone with no gender on record,
    // wait for an admin.
    reviewed: data.gender !== "boy",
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
  const [team, pupil] = await Promise.all([staff(), student()]);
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

const COLUMNS =
  "id, url, thumb_url, width, height, owner, owner_name, created_at, album:gallery_albums(id, name), gallery_reactions(emoji, person)";

type Row = {
  id: string;
  url: string;
  thumb_url: string;
  width: number;
  height: number;
  owner: string;
  owner_name: string;
  created_at: string;
  album: { id: string; name: string } | null;
  gallery_reactions: { emoji: string; person: string }[];
};

function shape(row: Row, who: Viewer | null): Photo {
  const reactions: Record<string, number> = {};
  const mine: string[] = [];
  for (const r of row.gallery_reactions) {
    reactions[r.emoji] = (reactions[r.emoji] ?? 0) + 1;
    if (r.person === who?.person) mine.push(r.emoji);
  }
  const own = who?.ids.includes(row.owner) ?? false;
  return {
    id: row.id,
    url: row.url,
    thumb: row.thumb_url,
    width: row.width,
    height: row.height,
    album: row.album,
    createdAt: row.created_at,
    reactions,
    mine,
    // Visitors never learn who uploaded a photo.
    uploader: own ? "You" : who?.admin ? row.owner_name : null,
    canDelete: own || (who?.admin ?? false),
  };
}

/** Newest live photos first. Pass the last photo's time to get the next page. */
export async function livePhotos(
  who: Viewer | null,
  { album, before }: { album?: string; before?: string } = {},
): Promise<Photo[]> {
  let query = createAdminClient()
    .from("gallery_photos")
    .select(COLUMNS)
    .eq("status", "live")
    .order("created_at", { ascending: false })
    .limit(PAGE);
  if (album) query = query.eq("album_id", album);
  if (before) query = query.lt("created_at", before);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data as unknown as Row[]).map((row) => shape(row, who));
}

/** One live photo, for a shared link. */
export async function livePhoto(who: Viewer | null, id: string): Promise<Photo | null> {
  const { data, error } = await createAdminClient()
    .from("gallery_photos")
    .select(COLUMNS)
    .eq("status", "live")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? shape(data as unknown as Row, who) : null;
}
