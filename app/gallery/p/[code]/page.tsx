import type { Metadata } from "next";
import { galleryMetadata } from "../../metadata";
import { GalleryPage } from "../../view";

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return galleryMetadata((await params).code);
}

/** A photo that is in no album. */
export default function Page({ params }: Props) {
  return <GalleryPage load={async () => ({ p: (await params).code })} />;
}
