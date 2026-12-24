import "server-only";
import type { Photo } from "./gallery-shared";
import { currentStudentId } from "./student";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";

export type Viewer = {
  /** Value stored as the owner of a photo, reaction or report. */
  person: string;
  name: string;
  admin: boolean;
  /** Whether their uploads wait for an admin. */
  reviewed: boolean;
};

/** A signed in team member or registered student, otherwise null. */
export async function viewer(): Promise<Viewer | null> {
  const supabase = await createClient();
  const claims = await supabase.auth
    .getClaims()
    .then((r) => r.data?.claims)
    .catch(() => undefined);
  if (claims?.sub) {
    const { data, error } = await supabase
      .from("profiles")
      .select("full_name, role")
      .eq("id", claims.sub)
      .eq("active", true)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (data) {
      return {
        person: `staff:${claims.sub}`,
        name: data.full_name,
        admin: data.role === "admin",
        reviewed: false,
      };
    }
  }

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
    admin: false,
    // Boys' photos show at once. Girls', and anyone with no gender on record,
    // wait for an admin.
    reviewed: data.gender !== "boy",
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

function shape(row: Row, who: Viewer): Photo {
  const reactions: Record<string, number> = {};
  const mine: string[] = [];
  for (const r of row.gallery_reactions) {
    reactions[r.emoji] = (reactions[r.emoji] ?? 0) + 1;
    if (r.person === who.person) mine.push(r.emoji);
  }
  const own = row.owner === who.person;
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
    uploader: own ? "You" : who.admin ? row.owner_name : null,
    canDelete: own || who.admin,
  };
}

/** Newest live photos first. Pass the last photo's time to get the next page. */
export async function livePhotos(
  who: Viewer,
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
export async function livePhoto(who: Viewer, id: string): Promise<Photo | null> {
  const { data, error } = await createAdminClient()
    .from("gallery_photos")
    .select(COLUMNS)
    .eq("status", "live")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? shape(data as unknown as Row, who) : null;
}
