"use client";

// The viewer is yet-another-react-lightbox (MIT), by Igor Danchenko:
// github.com/igordanchenko/yet-another-react-lightbox. It brings swiping, pinch
// zoom, pull down to close, slideshow, fullscreen and download. The
// bar under the photo is ours.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Lightbox from "yet-another-react-lightbox";
import Counter from "yet-another-react-lightbox/plugins/counter";
import Download from "yet-another-react-lightbox/plugins/download";
import Fullscreen from "yet-another-react-lightbox/plugins/fullscreen";
import Slideshow from "yet-another-react-lightbox/plugins/slideshow";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/counter.css";
import { like, morePhotos, removePhoto, report } from "@/app/gallery/actions";
import { HEART, type Photo } from "@/lib/gallery-shared";
import { Heart } from "./heart";

const PAGE = 40;

const newestFirst = (a: Photo, b: Photo) => b.createdAt.localeCompare(a.createdAt);

/**
 * The photos to swipe through: only those in the opened photo's folder, fetched
 * from the server as the end gets close. A photo with no folder, and the sample
 * photos, use what the grid already has.
 */
function useFolder(grid: Photo[], id: string) {
  const [start] = useState(() => grid.find((p) => p.id === id));
  const album = start?.demo ? undefined : start?.album?.id;
  const [photos, setPhotos] = useState(() =>
    grid.filter((p) => p.album?.id === start?.album?.id),
  );
  const loaded = useRef(0);
  const done = useRef(false);
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (!album || busy.current || done.current) return;
    busy.current = true;
    try {
      const page = await morePhotos(loaded.current, album);
      done.current = page.length < PAGE;
      loaded.current += page.length;
      setPhotos((old) => {
        const fresh = new Map(page.map((p) => [p.id, p]));
        const kept = old.map((p) => fresh.get(p.id) ?? p);
        const added = page.filter((p) => !old.some((o) => o.id === p.id));
        return added.length ? [...kept, ...added].sort(newestFirst) : kept;
      });
    } catch {
      // What is already here still works; the next swipe tries again.
    } finally {
      busy.current = false;
    }
  }, [album]);

  useEffect(() => {
    load();
  }, [load]);

  const update = (photoId: string, next: Photo | null) =>
    setPhotos((old) => old.flatMap((p) => (p.id !== photoId ? [p] : next ? [next] : [])));

  return { photos, load, update };
}

export function Viewer({
  photos: grid,
  id,
  signedIn,
  onOpen,
  onChange,
}: {
  photos: Photo[];
  id: string;
  signedIn: boolean;
  onOpen: (id: string | null) => void;
  onChange: (id: string, next: Photo | null) => void;
}) {
  const [note, setNote] = useState("");
  const folder = useFolder(grid, id);
  const { photos, load } = folder;
  // Keeps the viewer and the grid behind it showing the same thing.
  const change = (photoId: string, next: Photo | null) => {
    folder.update(photoId, next);
    onChange(photoId, next);
  };
  const index = Math.max(0, photos.findIndex((p) => p.id === id));
  const photo = photos[index];

  const slides = useMemo(
    () =>
      photos.map((p) => ({
        src: p.url,
        width: p.width,
        height: p.height,

        alt: p.album ? `Photo from ${p.album.name}’s folder` : "Batch photo",
        download: { url: p.url, filename: `ragday27-${p.id.slice(0, 8)}.avif` },
      })),
    [photos],
  );

  useEffect(() => {
    setNote("");
    if (index >= photos.length - 5) load();
  }, [id, index, photos.length, load]);

  if (!photo) return null;

  const liked = photo.mine.includes(HEART);
  const total = photo.reactions[HEART] ?? 0;

  const toggle = async () => {
    const on = !liked;
    change(photo.id, {
      ...photo,
      reactions: { ...photo.reactions, [HEART]: total + (on ? 1 : -1) },
      mine: on ? [HEART] : [],
    });
    // Sample photos are not in the database, so their likes stay on this screen.
    if (photo.demo) return;
    const ok = await like(photo.id, on).catch(() => false);
    if (!ok) {
      change(photo.id, photo);
      setNote("Could not save your like.");
    }
  };

  const take = async (action: typeof report, question: string) => {
    if (!window.confirm(question)) return;
    const answer = await action(photo.id).catch(() => ({ ok: false, message: "Something went wrong. Try again." }));
    if (!answer.ok) return setNote(answer.message);
    onOpen(null);
    change(photo.id, null);
  };

  const bar = (
    <div className="rd-viewer__bar" key="bar">
      <p role="status">{note || photo.album?.name}</p>
      {photo.caption && <p className="rd-viewer__caption">{photo.caption}</p>}
      <div className="rd-viewer__actions">
        <Heart key={photo.id} liked={liked} total={total} onPress={toggle} />
          {photo.canDelete ? (
            <button type="button" onClick={() => take(removePhoto, "Delete this photo for good?")}>
              Delete
            </button>
          ) : (
            signedIn && !photo.demo && (
              <button type="button" onClick={() => take(report, "Report this photo? It is hidden until an admin checks it.")}>
                Report
              </button>
            )
          )}
      </div>
    </div>
  );

  return (
    <Lightbox
      className="rd-viewer"
      open
      close={() => onOpen(null)}
      index={index}
      slides={slides}
      on={{ view: ({ index: i }) => photos[i] && photos[i].id !== id && onOpen(photos[i].id) }}
      plugins={[Counter, Slideshow, Fullscreen, Download, Zoom]}
      controller={{ closeOnPullDown: true, closeOnBackdropClick: true }}
      carousel={{ finite: photos.length < 2, padding: 0, spacing: "8%" }}
      animation={{ swipe: 320 }}
      zoom={{ maxZoomPixelRatio: 3, scrollToZoom: true }}
      slideshow={{ delay: 3500 }}
      render={{ controls: () => bar }}
    />
  );
}
