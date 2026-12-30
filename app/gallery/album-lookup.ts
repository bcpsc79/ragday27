import { albumSlug } from "@/lib/gallery-shared";
import { createAdminClient } from "@/lib/supabase/admin";

/** The album whose name, or ID, an address carries. */
export async function findAlbum(params: Promise<{ album: string }>) {
  const wanted = decodeURIComponent((await params).album).normalize("NFC");
  const { data, error } = await createAdminClient()
    .from("gallery_albums")
    .select("id, name")
    .order("created_at");
  if (error) throw new Error(error.message);
  return data.find((a) => a.id === wanted || albumSlug(a.name) === wanted) ?? null;
}
