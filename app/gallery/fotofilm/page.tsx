import type { Metadata } from "next";
import { galleryMetadata } from "../metadata";
import { fotofilmId } from "./album";
import { GalleryPage, type Search } from "../view";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
  return galleryMetadata((await searchParams).p, "FotoFilm");
}

export default function Page({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <GalleryPage
      load={async () => {
        const search = await searchParams;
        return { ...search, album: await fotofilmId() };
      }}
    />
  );
}
