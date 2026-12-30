import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { findAlbum } from "../album-lookup";
import { galleryMetadata } from "../metadata";
import { GalleryPage, type Search } from "../view";

type Props = { params: Promise<{ album: string }>; searchParams: Promise<Search> };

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
