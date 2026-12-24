"use client";

// The upload screen is Uppy's Dashboard (MIT), github.com/transloadit/uppy:
// drag and drop, previews, progress for each photo and for the whole batch,
// pause, cancel and retry. The colours are ours.

import Uppy from "@uppy/core";
import Dashboard from "@uppy/react/dashboard";
import XHRUpload from "@uppy/xhr-upload";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import "@uppy/core/css/style.min.css";
import "@uppy/dashboard/css/style.min.css";
import { MAX_IMAGE_BYTES } from "@/lib/images";

/**
 * The photo as it is, when the server can take it: compressing it here and again
 * there would lose detail. Only a very big or unusual file is redrawn first.
 */
async function prepare(file: Blob): Promise<Blob> {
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
  return blob;
}

function create() {
  const uppy = new Uppy({
    restrictions: { allowedFileTypes: ["image/*"] },
    // Phone cameras often give every photo the same name.
    onBeforeFileAdded: () => true,
  }).use(XHRUpload, {
    endpoint: "/gallery/upload",
    fieldName: "photo",
    formData: true,
    // One at a time: the server has little processor to spare.
    limit: 1,
    allowedMetaFields: false,
  });

  uppy.addPreProcessor(async (ids) => {
    for (const id of ids) {
      const file = uppy.getFile(id);
      uppy.emit("preprocess-progress", file, { mode: "indeterminate", message: "Preparing photos" });
      try {
        const data = await prepare(file.data as Blob);
        if (data !== file.data) uppy.setFileState(id, { data, size: data.size, type: data.type });
      } catch {
        // Sent as it is; the server says if it cannot read it.
      }
      uppy.emit("preprocess-complete", uppy.getFile(id));
    }
  });

  // Show the server's own words when it turns a photo down.
  uppy.on("upload-error", (file, _error, response) => {
    let message = "";
    try {
      message = JSON.parse((response as unknown as XMLHttpRequest).responseText).message;
    } catch {
      return;
    }
    // Uppy would call any refusal a network problem.
    if (file) uppy.setFileState(file.id, { error: message });
    uppy.setState({ error: message });
    uppy.info(`${file?.name}: ${message}`, "error", 8000);
  });

  return uppy;
}

export function Uploader({ reviewed }: { reviewed: boolean }) {
  const router = useRouter();
  const [uppy] = useState(create);

  useEffect(() => {
    const done = (result: { successful?: unknown[] }) => {
      const sent = result.successful?.length ?? 0;
      if (!sent) return;
      uppy.info(
        `${sent} added.${reviewed ? " They show after an admin approves them." : ""}`,
        "success",
        6000,
      );
      router.refresh();
    };
    uppy.on("complete", done);
    return () => {
      uppy.off("complete", done);
    };
  }, [uppy, router, reviewed]);

  return (
    <Dashboard
      uppy={uppy}
      theme="light"
      width="100%"
      height={440}
      proudlyDisplayPoweredByUppy={false}
      singleFileFullScreen={false}
      doneButtonHandler={() => uppy.clear()}
      note={reviewed ? "An admin checks your photos before others see them." : "Your photos show in the gallery at once."}
    />
  );
}
