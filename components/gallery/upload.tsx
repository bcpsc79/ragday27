"use client";

import { useRef, useState } from "react";
import { addPhoto } from "@/app/gallery/actions";
import type { Album } from "@/lib/gallery-shared";
import { MAX_IMAGE_BYTES } from "@/lib/images";

/**
 * The photo as it is, when the server can take it: compressing it here and again
 * there would lose detail. Only a very big or unusual file is redrawn first.
 */
async function prepare(file: File): Promise<File> {
  const accepted = ["image/jpeg", "image/png", "image/webp"].includes(file.type);
  if (accepted && file.size <= MAX_IMAGE_BYTES) return file;
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 4096 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.92));
  if (!blob) throw new Error("no image");
  return new File([blob], "photo.jpg", { type: "image/jpeg" });
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** The server limits how fast forms arrive, so a refused send is tried again. */
async function send(data: FormData) {
  for (const delay of [0, 3000, 8000]) {
    await wait(delay);
    try {
      return await addPhoto(data);
    } catch {
      // Try again.
    }
  }
  return { ok: false as const, message: "No answer from the server." };
}

export function Upload({
  albums,
  reviewed,
  onDone,
}: {
  albums: Album[];
  reviewed: boolean;
  onDone: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [album, setAlbum] = useState("");
  const [progress, setProgress] = useState("");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);

  const start = async () => {
    setBusy(true);
    setResult("");
    const failed: File[] = [];
    let sent = 0;
    let problem = "";
    for (const [i, file] of files.entries()) {
      setProgress(`Adding ${i + 1} of ${files.length}`);
      const data = new FormData();
      data.set("album", album);
      try {
        data.set("photo", await prepare(file));
      } catch {
        problem = `This phone can’t read ${file.name}. Use a JPG or PNG.`;
        continue;
      }
      const answer = await send(data);
      if (answer.ok) sent++;
      else {
        problem = answer.message;
        failed.push(file);
      }
    }
    setProgress("");
    setBusy(false);
    setFiles(failed);
    const added = sent
      ? `${sent} added.${reviewed ? " They show after an admin approves them." : ""}`
      : "";
    setResult([added, problem].filter(Boolean).join(" "));
    if (sent) onDone();
  };

  return (
    <>
      <button type="button" className="rd-btn-primary" onClick={() => dialog.current?.showModal()}>
        Add photos
      </button>
      <dialog ref={dialog} className="rd-gallery__upload" aria-labelledby="rd-upload-title">
        <h2 id="rd-upload-title">Add photos</h2>
        <label>
          Photos
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={busy}
            onChange={(e) => {
              setFiles([...(e.target.files ?? [])]);
              setResult("");
              e.target.value = "";
            }}
          />
        </label>
        {files.length > 0 && (
          <p>{files.length} picked.</p>
        )}
        <label>
          Album (pick one or type a new name)
          <input
            list="rd-albums"
            maxLength={40}
            value={album}
            disabled={busy}
            onChange={(e) => setAlbum(e.target.value)}
          />
          <datalist id="rd-albums">
            {albums.map((a) => (
              <option value={a.name} key={a.id} />
            ))}
          </datalist>
        </label>
        {reviewed && <p>An admin checks your photos before others see them.</p>}
        <p role="status">{progress || result}</p>
        <div className="rd-gallery__row">
          <button
            type="button"
            className="rd-admin-button rd-admin-button--solid"
            disabled={busy || !files.length}
            onClick={start}
          >
            Upload
          </button>
          <button type="button" className="rd-admin-button" disabled={busy} onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>
      </dialog>
    </>
  );
}
