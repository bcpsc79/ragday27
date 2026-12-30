import type { Metadata } from "next";
import { GalleryPage, type Search } from "./view";

export const metadata: Metadata = {
  title: "Gallery - Rag Day 27",
  robots: { index: false },
};

export default function Page({ searchParams }: { searchParams: Promise<Search> }) {
  return <GalleryPage load={() => searchParams} />;
}
