import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Gallery } from "@/components/gallery/gallery";
import { Footer } from "@/components/home/footer";
import { Header } from "@/components/home/header";
import { Spinner } from "@/components/spinner";
import { galleryReady, livePhoto, livePhotos, viewer } from "@/lib/gallery";
import { DEMO_PHOTOS } from "@/lib/gallery-demo";
import type { Album, Photo } from "@/lib/gallery-shared";
import { createAdminClient } from "@/lib/supabase/admin";
import "@/components/home/home.css";
import "@/components/admin/admin.css";
import "@/components/gallery/gallery.css";

export const metadata: Metadata = {
  title: "Gallery - Rag Day 27",
  robots: { index: false },
};

type Search = Promise<{ album?: string; p?: string }>;

const isId = (value?: string) => (value && /^[0-9a-f-]{36}$/i.test(value) ? value : undefined);

async function Content({ searchParams }: { searchParams: Search }) {
  const who = await viewer();
  if (!who) {
    return (
      <div className="rd-gallery__gate">
        <h1>Gallery</h1>
        <p>Photos are for the batch only. Sign in with your roll and ID number to see and add them.</p>
        <Link className="rd-btn-primary" href="/student/login">
          Student login
        </Link>
      </div>
    );
  }

  const search = await searchParams;
  const album = isId(search.album);
  const linked = isId(search.p);
  const ready = await galleryReady();
  let photos: Photo[] = [];
  let albums: Album[] = [];
  let open: Photo | null = null;
  if (ready) {
    const [list, names, one] = await Promise.all([
      livePhotos(who, { album }),
      createAdminClient()
        .from("gallery_album_list")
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
      // A different album starts the list again.
      key={album ?? "all"}
      initial={!album && photos.length === 0 ? DEMO_PHOTOS : photos}
      albums={albums}
      album={album}
      linked={open}
      reviewed={who.reviewed}
      ready={ready}
    />
  );
}

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <div className="rd-page rd-redesign rd-default">
      <Header alwaysShowLogo />
      <div className="rd-main-content-wrapper">
        <main className="rd-gallery">
          <Suspense fallback={<Spinner className="scaling-squares-spinner--page" />}>
            <Content searchParams={searchParams} />
          </Suspense>
        </main>
        <Footer />
      </div>
    </div>
  );
}
