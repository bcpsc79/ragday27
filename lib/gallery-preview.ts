import { photoRange } from "@/lib/gallery-shared";
import { createAdminClient } from "@/lib/supabase/admin";

/** What a shared link may show: a live photo that anyone may see, or null. */
export async function previewPhoto(ref: string) {
  const range = photoRange(ref);
  if (!range) return null;
  const { data, error } = await createAdminClient()
    .from("gallery_photos")
    .select("thumb_url, width, height, caption")
    .gte("id", range[0])
    .lte("id", range[1])
    .eq("status", "live")
    .eq("audience", "all")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as { thumb_url: string; width: number; height: number; caption: string } | null;
}
