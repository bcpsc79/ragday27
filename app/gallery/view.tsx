import { randomInt } from "node:crypto";
import { Suspense } from "react";
import { Gallery } from "@/components/gallery/gallery";
import { Footer } from "@/components/home/footer";
import { Header } from "@/components/home/header";
import { Spinner } from "@/components/spinner";
import { galleryReady, livePhoto, livePhotos, seesAll, shuffledPhotos, viewer } from "@/lib/gallery";
import { DEMO_PHOTOS } from "@/lib/gallery-demo";
import type { Album, GalleryView, Photo } from "@/lib/gallery-shared";
import { createAdminClient } from "@/lib/supabase/admin";
import "@/components/home/home.css";
import "@/components/admin/admin.css";
import "@/components/acorn/acorn.css";
import "@/components/gallery/gallery.css";

export type Search = { album?: string; p?: string; view?: string };

const isId = (value?: string) => (value && /^[0-9a-f-]{36}$/i.test(value) ? value : undefined);

async function Content({ load, girlsOnly }: { load: () => Promise<Search>; girlsOnly?: boolean }) {
  const who = await viewer();

  const search = await load();
  const album = isId(search.album);
  const linked = isId(search.p);
  const view: GalleryView = album
    ? "album"
    : search.view === "albums" || search.view === "one-by-one"
      ? search.view
      : "shuffled";
  // A new mix on every visit.
  const seed = view === "shuffled" ? randomInt(2 ** 31) : undefined;
  const ready = await galleryReady();
  let photos: Photo[] = [];
  let albums: Album[] = [];
  let open: Photo | null = null;
  if (ready) {
    const [list, names, one] = await Promise.all([
      seed === undefined ? livePhotos(who, { album, girlsOnly }) : shuffledPhotos(who, seed),
      createAdminClient()
        .from(seesAll(who) ? "gallery_album_list" : "gallery_album_list_public")
        .select("id, name, photos, cover")
        .order("latest", { ascending: false }),
      linked ? livePhoto(who, linked) : null,
    ]);
    if (names.error) throw new Error(names.error.message);
    photos = list;
    albums = names.data as Album[];
    open = one;
  }

  return (
    <Gallery
      // A different album or view starts the list again.
      key={album ?? view}
      initial={!album && photos.length === 0 ? DEMO_PHOTOS : photos}
      albums={albums}
      album={album}
      girlsOnly={girlsOnly}
      view={view}
      seed={seed}
      linked={open}
      signedIn={Boolean(who)}
      ready={ready}
    />
  );
}

export function GalleryPage({
  load,
  girlsOnly,
}: {
  load: () => Promise<Search>;
  /** Only the photos that girls and admins alone may see. */
  girlsOnly?: boolean;
}) {
  return (
    <div className="rd-page rd-redesign rd-default">
      <Header alwaysShowLogo />
      <div className="rd-main-content-wrapper">
        <main className="rd-gallery">
          <Suspense fallback={<Spinner className="scaling-squares-spinner--page" />}>
            <Content load={load} girlsOnly={girlsOnly} />
          </Suspense>
        </main>
        <Footer />
      </div>
    </div>
  );
}
