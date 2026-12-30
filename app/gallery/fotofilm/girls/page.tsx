import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { seesAll, viewer } from "@/lib/gallery";
import { GalleryPage, type Search } from "../../view";
import { fotofilmId } from "../album";

export const metadata: Metadata = {
  title: "Girls-only photos - Rag Day 27",
  robots: { index: false },
};

export default function Page({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <GalleryPage
      girlsOnly
      load={async () => {
        const search = await searchParams;
        if (!seesAll(await viewer())) redirect("/gallery/fotofilm");
        return { ...search, album: await fotofilmId() };
      }}
    />
  );
}
