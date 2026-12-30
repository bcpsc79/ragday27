import type { Metadata } from "next";
import { previewPhoto } from "@/lib/gallery-preview";
import { GalleryPage, type Search } from "./view";

/** A link to one photo carries that photo as its preview. */
export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
  const { p } = await searchParams;
  const photo = p ? await previewPhoto(p) : null;
  const title = photo ? "Photo - Rag Day 27" : "Gallery - Rag Day 27";
  const description = photo?.caption || "Photos from Rag Day 27, BCPSC SSC 27.";
  // The preview is made from the small copy, which is at most 1200 pixels high or wide.
  const scale = photo ? Math.min(1, 1200 / Math.max(photo.width, photo.height)) : 1;
  const images = photo
    ? [
        {
          url: `/og/photo/${p}`,
          width: Math.round(photo.width * scale),
          height: Math.round(photo.height * scale),
          type: "image/jpeg",
        },
      ]
    : undefined;
  return {
    title,
    description,
    // Shared by hand, not listed by search engines.
    robots: { index: false },
    // Without a photo, the site's own preview picture is left in place.
    ...(images && {
      openGraph: { title, description, siteName: "Rag Day 27", type: "website", images },
      twitter: { card: "summary_large_image", title, description, images },
    }),
  };
}

export default function Page({ searchParams }: { searchParams: Promise<Search> }) {
  return <GalleryPage load={() => searchParams} />;
}
