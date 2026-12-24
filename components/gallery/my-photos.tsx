/* eslint-disable @next/next/no-img-element */
"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { removePhoto, saveCaption } from "@/app/gallery/actions";
import type { OwnPhoto } from "@/lib/gallery-shared";

const STATUS = {
  live: "",
  pending: "Waiting for an admin",
  hidden: "Hidden until an admin checks it",
};

function Card({ photo }: { photo: OwnPhoto }) {
  const router = useRouter();
  const [caption, setCaption] = useState(photo.caption);
  const [note, setNote] = useState("");
  const [busy, start] = useTransition();

  const run = (action: () => Promise<{ ok: boolean; message: string }>) =>
    start(async () => {
      const answer = await action().catch(() => ({ ok: false, message: "Something went wrong. Try again." }));
      setNote(answer.message);
      if (answer.ok) router.refresh();
    });

  return (
    <li className="rd-mine__card">
      <a href={photo.url} target="_blank" rel="noreferrer">
        <img src={photo.thumb} alt={photo.caption || "Your photo"} loading="lazy" />
      </a>
      {STATUS[photo.status] && <p>{STATUS[photo.status]}</p>}
      <label>
        Details
        <textarea
          rows={2}
          maxLength={200}
          value={caption}
          onChange={(e) => {
            setCaption(e.target.value);
            setNote("");
          }}
        />
      </label>
      <div className="rd-gallery__row">
        <button
          type="button"
          className="rd-admin-button rd-admin-button--solid"
          disabled={busy || caption.trim() === photo.caption}
          onClick={() => run(() => saveCaption(photo.id, caption))}
        >
          Save
        </button>
        <button
          type="button"
          className="rd-admin-button"
          disabled={busy}
          onClick={() => window.confirm("Delete this photo for good?") && run(() => removePhoto(photo.id))}
        >
          Delete
        </button>
      </div>
      <p role="status">{note}</p>
    </li>
  );
}

export function MyPhotos({ photos }: { photos: OwnPhoto[] }) {
  if (!photos.length) return <p>You have not added any photos yet.</p>;
  return (
    <ul className="rd-mine">
      {photos.map((photo) => (
        <Card photo={photo} key={photo.id} />
      ))}
    </ul>
  );
}
