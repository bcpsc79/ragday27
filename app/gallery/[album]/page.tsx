import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { albumSlug } from "@/lib/gallery-shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { galleryMetadata } from "../metadata";
import { GalleryPage, type Search } from "../view";

type Props = { params: Promise<{ album: string }>; searchParams: Promise<Search> };

/** The album whose name, or ID, this address carries. */
async function findAlbum(params: Props["params"]) {
  const wanted = decodeURIComponent((await params).album).normalize("NFC");
  const { data, error } = await createAdminClient()
    .from("gallery_albums")
    .select("id, name")
    .order("created_at");
  if (error) throw new Error(error.message);
  return data.find((a) => a.id === wanted || albumSlug(a.name) === wanted) ?? null;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [album, search] = await Promise.all([findAlbum(params), searchParams]);
  return galleryMetadata(search.p, album?.name);
}

export default function Page({ params, searchParams }: Props) {
  return (
    <GalleryPage
      load={async () => {
        const [album, search] = await Promise.all([findAlbum(params), searchParams]);
        if (!album) redirect(search.p ? `/gallery?p=${encodeURIComponent(search.p)}` : "/gallery");
        return { ...search, album: album.id };
      }}
    />
  );
}
