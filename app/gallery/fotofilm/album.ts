import { createAdminClient } from "@/lib/supabase/admin";

/** The studio's album, which the import makes under a staff owner. */
export async function fotofilmId() {
  const { data, error } = await createAdminClient()
    .from("gallery_albums")
    .select("id")
    .eq("name", "FotoFilm")
    .like("owner", "staff:%")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.id as string | undefined;
}
