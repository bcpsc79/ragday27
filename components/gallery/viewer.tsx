"use client";

// The viewer is yet-another-react-lightbox (MIT), by Igor Danchenko:
// github.com/igordanchenko/yet-another-react-lightbox. It brings swiping, pinch
// zoom, pull down to close, slideshow, fullscreen and download. The
// bar with reactions is ours.
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Lightbox from "yet-another-react-lightbox";
import Counter from "yet-another-react-lightbox/plugins/counter";
import Download from "yet-another-react-lightbox/plugins/download";
import Fullscreen from "yet-another-react-lightbox/plugins/fullscreen";
import Slideshow from "yet-another-react-lightbox/plugins/slideshow";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/counter.css";
import { morePhotos, react, removePhoto, report } from "@/app/gallery/actions";
import { type Photo, REACTIONS } from "@/lib/gallery-shared";
import { type Likes, likes } from "@/lib/lyket";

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
  const cursor = useRef<string | null>(null);
  const done = useRef(false);
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (!album || busy.current || done.current) return;
    busy.current = true;
    try {
      const page = await morePhotos(cursor.current, album);
      done.current = page.length < PAGE;
      cursor.current = page.at(-1)?.createdAt ?? cursor.current;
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

/** Lyket's count for the open photo. Null until it answers. */
function useHeart(key: string, id: string | undefined) {
  const [state, setState] = useState<(Likes & { id: string }) | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    if (!key || !id) return;
    let live = true;
    // A short wait, so swiping past photos does not call for each one.
    const timer = setTimeout(() => {
      likes(key, id).then(
        (next) => live && setState({ ...next, id }),
        () => {},
      );
    }, 300);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key, id]);

  const heart = state && state.id === id ? state : null;

  const press = async () => {
    if (!heart || busy.current) return;
    busy.current = true;
    setState({ ...heart, liked: !heart.liked, total: heart.total + (heart.liked ? -1 : 1) });
    try {
      const next = await likes(key, heart.id, true);
      setState((now) => (now?.id === heart.id ? { ...next, id: heart.id } : now));
    } catch {
      setState((now) => (now?.id === heart.id ? heart : now));
    } finally {
      busy.current = false;
    }
  };

  return { heart, press };
}

export function Viewer({
  photos: grid,
  id,
  signedIn,
  lyketKey,
  onOpen,
  onChange,
}: {
  photos: Photo[];
  id: string;
  signedIn: boolean;
  lyketKey: string;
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

  const { heart, press } = useHeart(lyketKey, photo?.demo ? undefined : photo?.id);

  useEffect(() => {
    setNote("");
    if (index >= photos.length - 5) load();
  }, [id, index, photos.length, load]);

  if (!photo) return null;

  const toggle = async (emoji: string) => {
    if (!signedIn) return setNote("login");
    const on = !photo.mine.includes(emoji);
    const count = (photo.reactions[emoji] ?? 0) + (on ? 1 : -1);
    const reactions = { ...photo.reactions, [emoji]: count };
    if (count < 1) delete reactions[emoji];
    change(photo.id, {
      ...photo,
      reactions,
      mine: on ? [...photo.mine, emoji] : photo.mine.filter((e) => e !== emoji),
    });
    const ok = await react(photo.id, emoji, on).catch(() => false);
    if (!ok) {
      change(photo.id, photo);
      setNote("Could not save your reaction.");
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
      <p role="status">
        {note === "login" ? (
          <Link href="/student/login?next=gallery">Log in to react</Link>
        ) : (
          note || photo.album?.name
        )}
      </p>
      {!photo.demo && (
        <div className="rd-viewer__actions">
          <button type="button" aria-label="Like" aria-pressed={heart?.liked ?? false} onClick={press}>
            <span>{REACTIONS[0]}</span>
            {heart?.total || ""}
          </button>
          {/* The first one, the heart, is Lyket's button above. */}
          {REACTIONS.slice(1).map((emoji) => (
            <button type="button" key={emoji} aria-pressed={photo.mine.includes(emoji)} onClick={() => toggle(emoji)}>
              <span>{emoji}</span>
              {photo.reactions[emoji] ?? ""}
            </button>
          ))}
          {photo.canDelete ? (
            <button type="button" onClick={() => take(removePhoto, "Delete this photo for good?")}>
              Delete
            </button>
          ) : (
            signedIn && (
              <button type="button" onClick={() => take(report, "Report this photo? It is hidden until an admin checks it.")}>
                Report
              </button>
            )
          )}
        </div>
      )}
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
