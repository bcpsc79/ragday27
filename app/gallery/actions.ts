"use server";

import { guest, livePhotos, seesAll, shuffledPhotos, type Viewer, viewer } from "@/lib/gallery";
import { HEART } from "@/lib/gallery-shared";
import { deleteImage } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SIGN_IN = "Log in again, then retry.";

/** The next page of photos: one folder's, all mixed by a seed, or all folder by folder. */
export async function morePhotos(offset: number, { album, seed, girlsOnly }: { album?: string; seed?: number; girlsOnly?: boolean }) {
  const who = await viewer();
  if (!Number.isSafeInteger(offset) || offset < 0 || (album && !UUID.test(album))) return [];
  if (seed !== undefined) return Number.isSafeInteger(seed) ? shuffledPhotos(who, seed, offset) : [];
  return livePhotos(who, { offset, album, girlsOnly: girlsOnly === true });
}

/** The live photo with this ID that this person may see, or null. */
async function live(id: string, who: Viewer | null) {
  if (!UUID.test(id)) return null;
  let query = createAdminClient()
    .from("gallery_photos")
    .select("id")
    .eq("id", id)
    .eq("status", "live");
  if (!seesAll(who)) query = query.eq("audience", "all");
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

/** Adds or takes back a like. Visitors can like without logging in. */
export async function like(id: string, on: boolean): Promise<boolean> {
  const who = await viewer();
  if (!(await live(id, who))) return false;
  const person = who?.person ?? (await guest(true))!;
  const table = createAdminClient().from("gallery_reactions");
  const row = { photo_id: id, person, emoji: HEART };
  const { error } = on ? await table.upsert(row) : await table.delete().match(row);
  return !error;
}

/** Hides a photo until an admin has looked at it. */
export async function report(id: string): Promise<{ ok: boolean; message: string }> {
  const who = await viewer();
  if (!who) return { ok: false, message: SIGN_IN };
  if (!(await live(id, who))) return { ok: false, message: "That photo is no longer here." };
  const db = createAdminClient();
  const { error } = await db.from("gallery_reports").insert({ photo_id: id, person: who.person });
  if (error?.code === "23505") {
    return { ok: false, message: "An admin already checked your report on this photo." };
  }
  if (error) return { ok: false, message: "Could not report it. Try again." };
  const hidden = await db.from("gallery_photos").update({ status: "hidden" }).eq("id", id);
  if (hidden.error) return { ok: false, message: "Could not report it. Try again." };
  return { ok: true, message: "Hidden. An admin will check it." };
}

/** A student writes the details of their own photo. */
export async function saveCaption(id: string, text: string): Promise<{ ok: boolean; message: string }> {
  const who = (await viewer())?.student;
  if (!who) return { ok: false, message: SIGN_IN };
  if (!UUID.test(id)) return { ok: false, message: "That photo is no longer here." };
  const caption = String(text).trim().slice(0, 200);
  const db = createAdminClient();
  const found = await db
    .from("gallery_photos")
    .select("status")
    .eq("id", id)
    .eq("owner", who.person)
    .maybeSingle();
  if (found.error) return { ok: false, message: "Could not save it. Try again." };
  if (!found.data) return { ok: false, message: "That photo is no longer here." };
  // Words are checked like photos: for those who need review, new text puts a
  // live photo back in the queue.
  const again = who.reviewed && caption !== "" && found.data.status === "live";
  const { error } = await db
    .from("gallery_photos")
    .update(again ? { caption, status: "pending" } : { caption })
    .eq("id", id)
    .eq("owner", who.person);
  if (error) return { ok: false, message: "Could not save it. Try again." };
  return { ok: true, message: again ? "Saved. It shows again after an admin approves it." : "Saved." };
}

/** The uploader removes their own photo; an admin removes any. */
export async function removePhoto(id: string): Promise<{ ok: boolean; message: string }> {
  const who = await viewer();
  if (!who) return { ok: false, message: SIGN_IN };
  if (!UUID.test(id)) return { ok: false, message: "That photo is no longer here." };
  let query = createAdminClient().from("gallery_photos").delete().eq("id", id);
  if (!who.admin) query = query.in("owner", who.ids);
  const { data, error } = await query.select("url, thumb_url");
  if (error) return { ok: false, message: "Could not delete it. Try again." };
  if (!data?.length) return { ok: false, message: "That photo is no longer here." };
  await Promise.all([
    deleteImage(data[0].url, "gallery"),
    deleteImage(data[0].thumb_url, "thumbs"),
  ]);
  return { ok: true, message: "Deleted." };
}
