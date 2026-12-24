"use server";

import { guest, livePhotos, viewer } from "@/lib/gallery";
import { HEART } from "@/lib/gallery-shared";
import { deleteImage, pickedFile, uploadPhoto } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SIGN_IN = "Log in again, then retry.";

/** The next page of photos: all of them or one folder's. */
export async function morePhotos(offset: number, album?: string) {
  const who = await viewer();
  if (!Number.isSafeInteger(offset) || offset < 0 || (album && !UUID.test(album))) return [];
  return livePhotos(who, { offset, album });
}

export type Uploaded = { ok: true; waiting: boolean } | { ok: false; message: string };

export async function addPhoto(data: FormData): Promise<Uploaded> {
  const who = (await viewer())?.student;
  if (!who) return { ok: false, message: "Log in with your roll and ID number to add photos." };
  const file = pickedFile(data, "photo");
  if (!file) return { ok: false, message: "Pick a photo." };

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

/** The live photo with this ID, or null. */
async function live(id: string) {
  if (!UUID.test(id)) return null;
  const { data, error } = await createAdminClient()
    .from("gallery_photos")
    .select("id")
    .eq("id", id)
    .eq("status", "live")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

/** Adds or takes back a like. Visitors can like without logging in. */
export async function like(id: string, on: boolean): Promise<boolean> {
  if (!(await live(id))) return false;
  const person = (await viewer())?.person ?? (await guest(true))!;
  const table = createAdminClient().from("gallery_reactions");
  const row = { photo_id: id, person, emoji: HEART };
  const { error } = on ? await table.upsert(row) : await table.delete().match(row);
  return !error;
}

/** Hides a photo until an admin has looked at it. */
export async function report(id: string): Promise<{ ok: boolean; message: string }> {
  const who = await viewer();
  if (!who) return { ok: false, message: SIGN_IN };
  if (!(await live(id))) return { ok: false, message: "That photo is no longer here." };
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
