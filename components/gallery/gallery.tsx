/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { morePhotos } from "@/app/gallery/actions";
import { Spinner } from "@/components/spinner";
import { type Album, type GalleryView, HEART, type Photo, albumPath, photoCode, photoPath } from "@/lib/gallery-shared";
import { HeartIcon } from "./heart";
import { Viewer } from "./viewer";

const PAGE = 40;

const VIEWS: { view: GalleryView; label: string; href: string }[] = [
  { view: "shuffled", label: "Shuffled", href: "/gallery" },
  { view: "one-by-one", label: "One by one", href: "/gallery?view=one-by-one" },
  { view: "albums", label: "Albums", href: "/gallery?view=albums" },
];

/** Big photos: one column on a phone, two or three on wider screens. */
function useColumns() {
  const [columns, setColumns] = useState(1);
  useEffect(() => {
    const fit = () =>
      setColumns(window.innerWidth < 600 ? 1 : Math.max(2, Math.min(3, Math.floor(window.innerWidth / 440))));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return columns;
}

/**
 * Each photo goes to the shortest column so far. Unlike CSS columns, newer
 * photos stay near the top and loading more never moves what is on screen.
 */
export function Masonry({ photos, onOpen }: { photos: Photo[]; onOpen: (photo: Photo) => void }) {
  const count = useColumns();
  const columns = useMemo(() => {
    const list = Array.from({ length: count }, () => ({ height: 0, photos: [] as Photo[] }));
    for (const photo of photos) {
      const short = list.reduce((a, b) => (b.height < a.height ? b : a));
      short.photos.push(photo);
      short.height += photo.height / photo.width;
    }
    return list;
  }, [photos, count]);

  return (
    <div className="rd-gallery__grid">
      {columns.map((column, i) => (
        <div className="rd-gallery__column" key={i}>
          {column.photos.map((photo) => (
            <button
              type="button"
              className="rd-gallery__tile"
              key={photo.id}
              onClick={() => onOpen(photo)}
              aria-label={`Open photo${photo.album ? ` from ${photo.album.name}’s folder` : ""}`}
            >
              <img src={photo.thumb} alt="" width={photo.width} height={photo.height} loading="lazy" />
              {photo.reactions[HEART] > 0 && (
                <span className="rd-gallery__count">
                  <HeartIcon full />
                  {photo.reactions[HEART]}
                </span>
              )}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

/** The studio's album and the photos on its pinned card. */
export type Studio = { id: string; frames: string[] };

function StudioCard({ album, frames }: { album: Album; frames: string[] }) {
  return (
    <Link className="rd-gallery__studio" href={albumPath(album)}>
      <span className="rd-gallery__frames">
        {(frames.length ? frames : [album.cover]).map((src) => (
          <img key={src} src={src} alt="" />
        ))}
      </span>
      <span className="rd-gallery__studio-text">
        <strong>{album.name}</strong>
        <span>{album.photos} photos</span>
        <em>Pinned</em>
      </span>
    </Link>
  );
}

export function Gallery({
  initial,
  albums,
  studio,
  album,
  girlsOnly,
  view,
  seed: firstSeed,
  linked,
  signedIn,
  ready,
}: {
  initial: Photo[];
  albums: Album[];
  studio?: Studio;
  album?: string;
  girlsOnly?: boolean;
  view: GalleryView;
  /** The order of the shuffled view. */
  seed?: number;
  linked: Photo | null;
  signedIn: boolean;
  ready: boolean;
}) {
  const router = useRouter();
  const [photos, setPhotos] = useState(initial);
  // Kept from the first render: a refresh makes a new seed, which would mix up
  // what is already on screen.
  const [seed] = useState(firstSeed);
  const [done, setDone] = useState(initial.length < PAGE);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState<string | null>(linked?.id ?? null);
  const [shared, setShared] = useState(linked);
  const busy = useRef(false);
  const end = useRef<HTMLDivElement>(null);

  // After an upload the server sends a fresh first page.
  useEffect(() => {
    setPhotos((old) => {
      // The first real upload replaces the samples.
      const kept = initial.some((p) => !p.demo) ? old.filter((p) => !p.demo) : old;
      // A refreshed first page of the shuffled view is a different mix, not new photos.
      if (view === "shuffled" && kept.length) return kept;
      const known = new Set(kept.map((p) => p.id));
      const added = initial.filter((p) => !known.has(p.id));
      return added.length ? [...added, ...kept] : kept;
    });
  }, [initial, view]);

  const more = useCallback(async () => {
    if (busy.current || done || !photos.length) return;
    busy.current = true;
    setFailed(false);
    try {
      const next = await morePhotos(photos.length, { album, seed, girlsOnly });
      if (next.length < PAGE) setDone(true);
      setPhotos((old) => [...old, ...next.filter((n) => !old.some((o) => o.id === n.id))]);
    } catch {
      setFailed(true);
    } finally {
      busy.current = false;
    }
  }, [photos, done, album, seed, girlsOnly]);

  useEffect(() => {
    const mark = end.current;
    if (!mark || failed) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && more(),
      { rootMargin: "800px" },
    );
    observer.observe(mark);
    return () => observer.disconnect();
  }, [more, failed]);

  // The address follows the open photo, so it can be shared. Opening adds one
  // history step, so the phone's back button closes the photo, not the page.
  const pushed = useRef(false);
  const shown = useRef<Photo[]>([]);
  const open = useCallback((id: string | null) => {
    setOpenId(id);
    const url = new URL(window.location.href);
    const onPhoto = photoCode(url.pathname) !== null || url.searchParams.has("p");
    if (id) {
      const photo = shown.current.find((p) => p.id === id);
      if (!photo) return;
      url.pathname = photoPath(photo);
      url.search = "";
      if (!onPhoto) pushed.current = true;
      window.history[onPhoto ? "replaceState" : "pushState"](null, "", url);
      return;
    }
    setShared(null);
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else {
      url.pathname = url.pathname.replace(/\/p\/[0-9a-f]{6}$/, "");
      url.search = "";
      window.history.replaceState(null, "", url);
    }
  }, []);

  useEffect(() => {
    const back = () => {
      const url = new URL(window.location.href);
      const code = photoCode(url.pathname);
      const id = code ? shown.current.find((p) => p.id.startsWith(code))?.id : url.searchParams.get("p");
      if (!id) pushed.current = false;
      setOpenId(id ?? null);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);

  // The feed keeps a folder's photos together; each run gets one title. The
  // shuffled view is one untitled group.
  const groups: { id: string; name: string; photos: Photo[] }[] = [];
  for (const photo of photos) {
    const id = view === "shuffled" ? "" : (photo.album?.id ?? "");
    if (groups.at(-1)?.id !== id) groups.push({ id, name: id && (photo.album?.name ?? ""), photos: [] });
    groups.at(-1)!.photos.push(photo);
  }

  // A shared link may point at a photo further down than what is loaded, so it
  // goes first, and stays there when the grid reaches it.
  const list = shared ? [shared, ...photos.filter((p) => p.id !== shared.id)] : photos;
  shown.current = list;

  const change = (id: string, next: Photo | null) => {
    setPhotos((old) => old.flatMap((p) => (p.id !== id ? [p] : next ? [next] : [])));
    if (shared?.id === id) setShared(next);
    // Waits for the address to go back first, so the same page is refreshed.
    if (!next) setTimeout(() => router.refresh(), 100);
  };

  const pinned = albums.find((a) => a.id === studio?.id);

  return (
    <>
      <div className="rd-gallery__head">
        <h1>Gallery</h1>
        <nav className="rd-gallery__views" aria-label="Gallery views">
          {VIEWS.filter((v) => v.view !== view).map((v) => (
            <Link className="rd-btn-primary" href={v.href} key={v.view}>
              {v.label}
            </Link>
          ))}
        </nav>
      </div>

      {list.some((p) => p.demo) && (
        <p>
          These are sample photos from Wikimedia Commons (by NiloyBCPSC, Niloy Nasif and Md. R
          Ratul, CC BY-SA 4.0 or CC0).{" "}
          {ready ? "They go away when the first photo is added." : "Uploads open soon."}
        </p>
      )}

      {view === "albums" ? (
        <>
          {pinned && <StudioCard album={pinned} frames={studio!.frames} />}
          <ul className="rd-gallery__folders">
            {(albums.length
              ? albums.filter((a) => a !== pinned).map((a) => ({
                  ...a,
                  href: albumPath(a),
                }))
              : [{ id: "demo", name: "Sample photos", cover: initial[0]?.thumb, href: "/gallery" }]
            ).map((a) => (
              <li key={a.id}>
                <Link href={a.href}>
                  <img src={a.cover} alt="" loading="lazy" />
                  <span>{a.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          {photos.length === 0 && <p>No photos here yet.</p>}
          {groups.map((group) => (
            <section key={group.photos[0].id}>
              {group.name && <h2 className="rd-gallery__title">{group.name}</h2>}
              <Masonry photos={group.photos} onOpen={(p) => open(p.id)} />
            </section>
          ))}
          <div ref={end} className="rd-gallery__end">
            {failed ? (
              <button type="button" className="rd-admin-button" onClick={more}>
                Couldn’t load more. Try again
              </button>
            ) : (
              !done && <Spinner label="Loading more" className="scaling-squares-spinner--small" />
            )}
          </div>
        </>
      )}

      {openId && (
        <Viewer
          photos={list}
          id={openId}
          signedIn={signedIn}
          onOpen={open}
          onChange={change}
          onMore={more}
        />
      )}

      <p className="rd-gallery__credit">
        Likes and folders from School Memories by Jotirmoy and Raiyan Bin Rashid.
      </p>
    </>
  );
}
