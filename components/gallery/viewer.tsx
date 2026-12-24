/* eslint-disable @next/next/no-img-element */
"use client";

import { PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { react, removePhoto, report } from "@/app/gallery/actions";
import { type Photo, REACTIONS } from "@/lib/gallery-shared";
import { Masonry } from "./gallery";

const SWIPE = 60;
const SLIDE_MS = 3500;

export function Viewer({
  photos,
  id,
  onOpen,
  onChange,
}: {
  photos: Photo[];
  id: string;
  onOpen: (id: string | null) => void;
  onChange: (id: string, next: Photo | null) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const down = useRef<{ x: number; y: number } | null>(null);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [note, setNote] = useState("");
  const index = photos.findIndex((p) => p.id === id);
  const photo = photos[index];

  const step = useCallback(
    (by: number) => {
      const next = photos[(index + by + photos.length) % photos.length];
      if (next) onOpen(next.id);
    },
    [photos, index, onOpen],
  );

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    setZoom(null);
    setNote("");
    dialog.current?.scrollTo({ top: 0 });
    // Keep the current thumbnail in the middle of the strip.
    const track = strip.current;
    const active = track?.querySelector<HTMLElement>("[aria-current]");
    if (track && active) {
      track.scrollTo({ left: active.offsetLeft - track.clientWidth / 2 + active.clientWidth / 2, behavior: "smooth" });
    }
  }, [id]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => step(1), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [playing, step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  if (!photo) return null;

  const toggle = async (emoji: string) => {
    const on = !photo.mine.includes(emoji);
    const count = (photo.reactions[emoji] ?? 0) + (on ? 1 : -1);
    const reactions = { ...photo.reactions, [emoji]: count };
    if (count < 1) delete reactions[emoji];
    onChange(photo.id, {
      ...photo,
      reactions,
      mine: on ? [...photo.mine, emoji] : photo.mine.filter((e) => e !== emoji),
    });
    const ok = await react(photo.id, emoji, on).catch(() => false);
    if (!ok) {
      onChange(photo.id, photo);
      setNote("Could not save your reaction.");
    }
  };

  const take = async (action: typeof report, question: string) => {
    if (!window.confirm(question)) return;
    setPlaying(false);
    const answer = await action(photo.id).catch(() => ({ ok: false, message: "Something went wrong. Try again." }));
    if (!answer.ok) return setNote(answer.message);
    onOpen(null);
    onChange(photo.id, null);
  };

  const swipeEnd = (e: PointerEvent) => {
    const from = down.current;
    down.current = null;
    if (!from || zoom) return;
    const dx = e.clientX - from.x;
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(e.clientY - from.y)) step(dx < 0 ? 1 : -1);
  };

  const related = photo.album ? photos.filter((p) => p.album?.id === photo.album?.id && p.id !== photo.id) : [];

  return (
    <dialog ref={dialog} className="rd-gallery__viewer" onClose={() => onOpen(null)} aria-label="Photo">
      <div className="rd-gallery__bar">
        <p>
          {photo.album?.name}
          {photo.uploader && ` · by ${photo.uploader}`}
        </p>
        <button type="button" className="rd-admin-button rd-admin-button--solid" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </div>

      <div
        className={`rd-gallery__stage${zoom ? " rd-zoomed" : ""}`}
        onPointerDown={(e) => (down.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={swipeEnd}
        onDoubleClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          setPlaying(false);
          setZoom((z) =>
            z
              ? null
              : { x: ((e.clientX - box.left) / box.width) * 100, y: ((e.clientY - box.top) / box.height) * 100 },
          );
        }}
        onPointerMove={(e) => {
          if (!zoom) return;
          const box = e.currentTarget.getBoundingClientRect();
          setZoom({ x: ((e.clientX - box.left) / box.width) * 100, y: ((e.clientY - box.top) / box.height) * 100 });
        }}
      >
        <img
          key={photo.id}
          src={photo.url}
          alt={photo.album ? `Photo from ${photo.album.name}` : "Batch photo"}
          draggable={false}
          style={zoom ? { transform: "scale(2.5)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
        />
        {photos.length > 1 && (
          <>
            <button type="button" className="rd-gallery__arrow rd-gallery__arrow--left" onClick={() => step(-1)} aria-label="Previous photo">
              ‹
            </button>
            <button type="button" className="rd-gallery__arrow rd-gallery__arrow--right" onClick={() => step(1)} aria-label="Next photo">
              ›
            </button>
          </>
        )}
      </div>

      <div className="rd-gallery__row">
        {!photo.demo && REACTIONS.map((emoji) => (
          <button
            type="button"
            key={emoji}
            className="rd-gallery__react"
            aria-pressed={photo.mine.includes(emoji)}
            onClick={() => toggle(emoji)}
          >
            {emoji} {photo.reactions[emoji] ?? 0}
          </button>
        ))}
        <button type="button" className="rd-admin-button" onClick={() => setPlaying((v) => !v)}>
          {playing ? "Pause" : "Slideshow"}
        </button>
        <a className="rd-admin-button" href={photo.url} download={`ragday27-${photo.id.slice(0, 8)}.avif`}>
          Download
        </a>
        {photo.demo ? null : photo.canDelete ? (
          <button type="button" className="rd-admin-button" onClick={() => take(removePhoto, "Delete this photo for good?")}>
            Delete
          </button>
        ) : (
          <button
            type="button"
            className="rd-admin-button"
            onClick={() => take(report, "Report this photo? It is hidden until an admin checks it.")}
          >
            Report
          </button>
        )}
      </div>
      <p role="status">{note}</p>

      {photos.length > 1 && (
        <div className="rd-gallery__strip" ref={strip}>
          {photos.map((p, i) => (
            <button
              type="button"
              key={p.id}
              aria-current={p.id === id ? "true" : undefined}
              aria-label={`Photo ${i + 1}`}
              onClick={() => onOpen(p.id)}
            >
              <img src={p.thumb} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      {related.length > 0 && (
        <>
          <h2>More from {photo.album!.name}</h2>
          <Masonry photos={related} onOpen={(p) => onOpen(p.id)} />
        </>
      )}
    </dialog>
  );
}
