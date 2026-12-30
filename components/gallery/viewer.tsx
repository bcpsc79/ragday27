"use client";

// The viewer is yet-another-react-lightbox (MIT), by Igor Danchenko:
// github.com/igordanchenko/yet-another-react-lightbox. It brings swiping, pinch
// zoom, pull down to close, slideshow, fullscreen and download. The
// bar under the photo is ours.
import { useEffect, useMemo, useState } from "react";
import Lightbox from "yet-another-react-lightbox";
import Counter from "yet-another-react-lightbox/plugins/counter";
import Download from "yet-another-react-lightbox/plugins/download";
import Fullscreen from "yet-another-react-lightbox/plugins/fullscreen";
import Slideshow from "yet-another-react-lightbox/plugins/slideshow";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/counter.css";
import { like, report } from "@/app/gallery/actions";
import { albumPath, downloadUrl, HEART, type Photo } from "@/lib/gallery-shared";
import { Heart } from "./heart";

/** Swipes through every photo in the grid, in the same order. */
export function Viewer({
  photos,
  id,
  signedIn,
  onOpen,
  onChange,
  onMore,
}: {
  photos: Photo[];
  id: string;
  signedIn: boolean;
  onOpen: (id: string | null) => void;
  onChange: (id: string, next: Photo | null) => void;
  /** Loads the next page into the grid. */
  onMore: () => void;
}) {
  const [note, setNote] = useState("");
  const index = Math.max(0, photos.findIndex((p) => p.id === id));
  const photo = photos[index];

  const slides = useMemo(
    () =>
      photos.map((p) => ({
        src: p.url,
        width: p.width,
        height: p.height,

        alt: p.album ? `Photo from ${p.album.name}’s folder` : "Batch photo",
        // Older uploads may not be AVIF; they are saved as they are.
        download: {
          url: downloadUrl(p.url),
          filename: `ragday27-${p.id.slice(0, 8)}.${downloadUrl(p.url) === p.url ? p.url.split(".").pop() : "jpg"}`,
        },
      })),
    [photos],
  );

  useEffect(() => setNote(""), [id]);

  useEffect(() => {
    if (index >= photos.length - 5) onMore();
  }, [index, photos.length, onMore]);

  if (!photo) return null;

  const liked = photo.mine.includes(HEART);
  const total = photo.reactions[HEART] ?? 0;

  const toggle = async () => {
    const on = !liked;
    onChange(photo.id, {
      ...photo,
      reactions: { ...photo.reactions, [HEART]: total + (on ? 1 : -1) },
      mine: on ? [HEART] : [],
    });
    // Sample photos are not in the database, so their likes stay on this screen.
    if (photo.demo) return;
    const ok = await like(photo.id, on).catch(() => false);
    if (!ok) {
      onChange(photo.id, photo);
      setNote("Could not save your like.");
    }
  };

  const sendReport = async () => {
    if (!window.confirm("Report this photo? It is hidden until an admin checks it.")) return;
    const answer = await report(photo.id).catch(() => ({ ok: false, message: "Something went wrong. Try again." }));
    if (!answer.ok) return setNote(answer.message);
    onOpen(null);
    onChange(photo.id, null);
  };

  // Girls-only photos are not for passing on, and samples have no page of their own.
  const shareable = !photo.demo && !photo.url.includes("/studio-photo/");

  const share = async () => {
    const url = new URL(`${albumPath(photo.album)}?p=${photo.id}`, window.location.origin).href;
    try {
      if (navigator.share) return await navigator.share({ url });
      await navigator.clipboard.writeText(url);
      setNote("Link copied.");
    } catch (error) {
      // Closing the share sheet is not a failure.
      if ((error as Error).name !== "AbortError") setNote(url);
    }
  };

  const bar = (
    <div className="rd-viewer__bar" key="bar">
      {photo.album && (
        <p>
          <a href={albumPath(photo.album)}>{photo.album.name}</a>
        </p>
      )}
      <p role="status">{note || photo.caption}</p>
      <div className="rd-viewer__actions">
        <Heart key={photo.id} liked={liked} total={total} onPress={toggle} />
        {shareable && (
          <button type="button" onClick={share}>
            Share
          </button>
        )}
        {/* Deleting is done from the student page or the admin review page. */}
        {signedIn && !photo.demo && photo.uploader !== "You" && (
          <button type="button" onClick={sendReport}>
            Report
          </button>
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
      // Each girls-only photo is marked as it is fetched, so fetch fewer ahead.
      carousel={{ finite: photos.length < 2, padding: 0, spacing: "8%", preload: shareable ? 2 : 1 }}
      animation={{ swipe: 320 }}
      zoom={{ maxZoomPixelRatio: 3, scrollToZoom: true }}
      slideshow={{ delay: 3500 }}
      render={{ controls: () => bar }}
    />
  );
}
