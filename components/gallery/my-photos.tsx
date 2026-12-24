/* eslint-disable @next/next/no-img-element */
"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { removePhoto, saveCaption } from "@/app/gallery/actions";
import { Spinner } from "@/components/spinner";
import type { OwnPhoto } from "@/lib/gallery-shared";

const STATUS = {
  live: "In the gallery",
  pending: "Waiting for an admin",
  hidden: "Hidden until an admin checks it",
};

function Card({ photo }: { photo: OwnPhoto }) {
  const router = useRouter();
  const [caption, setCaption] = useState(photo.caption);
  const [note, setNote] = useState("");
  const [doing, setDoing] = useState<"save" | "delete">("save");
  const [busy, start] = useTransition();

  const run = (what: "save" | "delete", action: () => Promise<{ ok: boolean; message: string }>) => {
    setDoing(what);
    start(async () => {
      const answer = await action().catch(() => ({ ok: false, message: "Something went wrong. Try again." }));
      setNote(answer.message);
      if (answer.ok) router.refresh();
    });
  };

  return (
    <li className="rd-mine__card" aria-busy={busy}>
      <a className="rd-mine__photo" href={photo.url} target="_blank" rel="noreferrer">
        <img src={photo.thumb} alt={photo.caption || "Your photo"} loading="lazy" />
        <span className={`rd-mine__status rd-mine__status--${photo.status}`}>{STATUS[photo.status]}</span>
        {busy && <Spinner label={doing === "delete" ? "Deleting" : "Saving"} />}
      </a>
      <div className="rd-mine__body">
        <label>
          Details
          <textarea
            rows={2}
            maxLength={200}
            placeholder="What is happening here?"
            value={caption}
            onChange={(e) => {
              setCaption(e.target.value);
              setNote("");
            }}
          />
        </label>
        <div className="rd-mine__actions">
          <button
            type="button"
            className="rd-admin-button rd-admin-button--solid"
            disabled={busy || caption.trim() === photo.caption}
            onClick={() => run("save", () => saveCaption(photo.id, caption))}
          >
            {busy && doing === "save" ? "Saving" : "Save"}
          </button>
          <button
            type="button"
            className="rd-admin-button"
            disabled={busy}
            onClick={() =>
              window.confirm("Delete this photo for good?") && run("delete", () => removePhoto(photo.id))
            }
          >
            {busy && doing === "delete" ? "Deleting" : "Delete"}
          </button>
        </div>
        <p role="status">{note}</p>
      </div>
    </li>
  );
}

export function MyPhotos({ photos }: { photos: OwnPhoto[] }) {
  if (!photos.length) return <p className="rd-mine__empty">You have not added any photos yet.</p>;
  return (
    <ul className="rd-mine">
      {photos.map((photo) => (
        <Card photo={photo} key={photo.id} />
      ))}
    </ul>
  );
}
