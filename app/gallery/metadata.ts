import type { Metadata } from "next";
import { previewPhoto } from "@/lib/gallery-preview";

/** A link to one photo carries that photo as its preview. */
export async function galleryMetadata(p: string | undefined, name = "Gallery"): Promise<Metadata> {
  const photo = p ? await previewPhoto(p) : null;
  const title = `${photo && name === "Gallery" ? "Photo" : name} - Rag Day 27`;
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
