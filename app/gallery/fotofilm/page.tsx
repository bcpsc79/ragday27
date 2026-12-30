import type { Metadata } from "next";
import { fotofilmId } from "./album";
import { GalleryPage, type Search } from "../view";

export const metadata: Metadata = {
  title: "FotoFilm - Rag Day 27",
  robots: { index: false },
};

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
