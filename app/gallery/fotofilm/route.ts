import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/** A short link to the studio's album, which the import makes under a staff owner. */
export async function GET() {
  await connection();
  const { data, error } = await createAdminClient()
    .from("gallery_albums")
    .select("id")
    .eq("name", "FotoFilm")
    .like("owner", "staff:%")
    .maybeSingle();
  if (error) console.error("FotoFilm album lookup failed", error.message);
  redirect(data ? `/gallery?album=${data.id}` : "/gallery");
}
