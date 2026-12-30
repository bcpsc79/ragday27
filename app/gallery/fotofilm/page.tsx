import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { GalleryPage, type Search } from "../view";

export const metadata: Metadata = {
  title: "FotoFilm - Rag Day 27",
  robots: { index: false },
};

/** The studio's album, which the import makes under a staff owner. */
async function albumId() {
  const { data, error } = await createAdminClient()
    .from("gallery_albums")
    .select("id")
    .eq("name", "FotoFilm")
    .like("owner", "staff:%")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.id as string | undefined;
}

export default function Page({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <GalleryPage
      load={async () => {
        const search = await searchParams;
        return { ...search, album: await albumId() };
      }}
    />
  );
}
