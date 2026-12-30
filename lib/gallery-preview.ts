import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** What a shared link may show: a live photo that anyone may see, or null. */
export async function previewPhoto(id: string) {
  if (!UUID.test(id)) return null;
  const { data, error } = await createAdminClient()
    .from("gallery_photos")
    .select("thumb_url, width, height, caption")
    .eq("id", id)
    .eq("status", "live")
    .eq("audience", "all")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as { thumb_url: string; width: number; height: number; caption: string } | null;
}
