import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { findAlbum } from "../../../album-lookup";
import { galleryMetadata } from "../../../metadata";
import { GalleryPage } from "../../../view";

type Props = { params: Promise<{ album: string; code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [album, { code }] = await Promise.all([findAlbum(params), params]);
  return galleryMetadata(code, album?.name);
}

/** One photo's address: its album with that photo open. */
export default function Page({ params }: Props) {
  return (
    <GalleryPage
      load={async () => {
        const [album, { code }] = await Promise.all([findAlbum(params), params]);
        if (!album) redirect(`/gallery/p/${encodeURIComponent(code)}`);
        return { album: album.id, p: code };
      }}
    />
  );
}
