import type { Metadata } from "next";
import { galleryMetadata } from "./metadata";
import { GalleryPage, type Search } from "./view";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
  return galleryMetadata((await searchParams).p);
}

export default function Page({ searchParams }: { searchParams: Promise<Search> }) {
  return <GalleryPage load={() => searchParams} />;
}
