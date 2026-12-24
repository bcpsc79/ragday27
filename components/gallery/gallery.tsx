/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { morePhotos } from "@/app/gallery/actions";
import { Spinner } from "@/components/spinner";
import { type Album, type Photo, REACTIONS } from "@/lib/gallery-shared";
import { Upload } from "./upload";
import { Viewer } from "./viewer";

const PAGE = 40;

/** Two columns on a phone, up to five on a wide screen. */
function useColumns() {
  const [columns, setColumns] = useState(2);
  useEffect(() => {
    const fit = () =>
      setColumns(Math.max(2, Math.min(5, Math.floor(window.innerWidth / 270))));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return columns;
}

/** The emoji counts on a tile. Hearts live in Lyket and show in the viewer. */
const counts = (photo: Photo) =>
  Object.entries(photo.reactions)
    .filter(([emoji]) => emoji !== REACTIONS[0])
    .map(([emoji, n]) => `${emoji} ${n}`)
    .join("  ");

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
              {counts(photo) && <span className="rd-gallery__count">{counts(photo)}</span>}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

export function Gallery({
  initial,
  albums,
  album,
  linked,
  signedIn,
  uploader,
  lyketKey,
  ready,
}: {
  initial: Photo[];
  albums: Album[];
  album?: string;
  linked: Photo | null;
  signedIn: boolean;
  /** Set for a logged in student. */
  uploader: { reviewed: boolean } | null;
  ready: boolean;
  lyketKey: string;
}) {
  const router = useRouter();
  const [photos, setPhotos] = useState(initial);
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
      const known = new Set(kept.map((p) => p.id));
      const added = initial.filter((p) => !known.has(p.id));
      return added.length ? [...added, ...kept] : kept;
    });
  }, [initial]);

  const more = useCallback(async () => {
    const last = photos.at(-1);
    if (busy.current || done || !last) return;
    busy.current = true;
    setFailed(false);
    try {
      const next = await morePhotos(last.createdAt, album);
      if (next.length < PAGE) setDone(true);
      setPhotos((old) => [...old, ...next.filter((n) => !old.some((o) => o.id === n.id))]);
    } catch {
      setFailed(true);
    } finally {
      busy.current = false;
    }
  }, [photos, done, album]);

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
  const open = useCallback((id: string | null) => {
    setOpenId(id);
    const url = new URL(window.location.href);
    if (id) {
      const first = !url.searchParams.has("p");
      url.searchParams.set("p", id);
      if (first) pushed.current = true;
      window.history[first ? "pushState" : "replaceState"](null, "", url);
      return;
    }
    setShared(null);
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else {
      url.searchParams.delete("p");
      window.history.replaceState(null, "", url);
    }
  }, []);

  useEffect(() => {
    const back = () => {
      const id = new URL(window.location.href).searchParams.get("p");
      if (!id) pushed.current = false;
      setOpenId(id);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);

  // A shared link may point at a photo further down than what is loaded.
  const list = shared && !photos.some((p) => p.id === shared.id) ? [shared, ...photos] : photos;

  const change = (id: string, next: Photo | null) => {
    setPhotos((old) => old.flatMap((p) => (p.id !== id ? [p] : next ? [next] : [])));
    if (shared?.id === id) setShared(next);
    if (!next) router.refresh();
  };

  return (
    <>
      <div className="rd-gallery__head">
        <h1>Gallery</h1>
        {ready &&
          (uploader ? (
            <Upload reviewed={uploader.reviewed} onDone={() => router.refresh()} />
          ) : (
            <Link className="rd-btn-primary rd-gallery__add" href="/student/login?next=gallery">
              Log in to add photos
            </Link>
          ))}
      </div>

      {albums.length > 0 && (
        <nav className="rd-gallery__albums" aria-label="Folders">
          <Link href="/gallery" aria-current={album ? undefined : "page"}>
            <img src={albums[0].cover} alt="" width="72" height="72" />
            <span>Everything</span>
          </Link>
          {albums.map((a) => (
            <Link href={`/gallery?album=${a.id}`} key={a.id} aria-current={a.id === album ? "page" : undefined}>
              <img src={a.cover} alt="" width="72" height="72" />
              <span>{a.name}</span>
            </Link>
          ))}
        </nav>
      )}

      {list.some((p) => p.demo) && (
        <p>
          These are sample photos from Wikimedia Commons (by NiloyBCPSC, Niloy Nasif and Md. R
          Ratul, CC BY-SA 4.0 or CC0).{" "}
          {ready ? "They go away when the first photo is added." : "Uploads open soon."}
        </p>
      )}

      {list.length === 0 ? (
        <p>No photos here yet. Add the first one.</p>
      ) : (
        <Masonry photos={list} onOpen={(p) => open(p.id)} />
      )}

      <div ref={end} className="rd-gallery__end">
        {failed ? (
          <button type="button" className="rd-admin-button" onClick={more}>
            Couldn’t load more. Try again
          </button>
        ) : (
          !done && <Spinner label="Loading more" className="scaling-squares-spinner--small" />
        )}
      </div>

      {openId && (
        <Viewer photos={list} id={openId} signedIn={signedIn} lyketKey={lyketKey} onOpen={open} onChange={change} />
      )}

      <p className="rd-gallery__credit">
        Reactions and folders from School Memories by Jotirmoy and Raiyan Bin Rashid.
      </p>
    </>
  );
}
