"use client";

import { useRef, useState, type ReactNode } from "react";

type Props = {
  /** Full size picture. Nothing is fetched until the viewer is opened. */
  src: string;
  /** What the picture shows, read out to screen readers. */
  alt: string;
  /** Heading above the picture. */
  title?: string;
  /** The link text that opens the viewer. */
  children: ReactNode;
};

/**
 * A link-style button that opens a picture on top of the page.
 * Built on <dialog>, so Escape, focus trapping and focus return come free.
 */
export function ImageViewer({ src, alt, title, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  function show() {
    setState("loading");
    setOpen(true);
    dialog.current?.showModal();
  }

  return (
    <>
      <button type="button" className="rd-viewer-link" onClick={show}>
        {children}
      </button>
      <dialog
        ref={dialog}
        className="rd-viewer"
        aria-label={title ?? alt}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          // A click on the dim area outside the panel lands on the dialog itself.
          if (event.target === dialog.current) dialog.current?.close();
        }}
      >
        {open && (
          <div className="rd-viewer-panel">
            <div className="rd-viewer-bar">
              <strong>{title ?? alt}</strong>
              <div className="rd-viewer-actions">
                <button
                  type="button"
                  className="rd-admin-button rd-admin-button--solid"
                  onClick={() => dialog.current?.close()}
                  autoFocus
                >
                  Close
                </button>
              </div>
            </div>
            <div className="rd-viewer-stage">
              {state === "loading" && <p>Loading photo</p>}
              {state === "failed" && (
                <p>This photo didn’t load.</p>
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={alt}
                hidden={state !== "ready"}
                onLoad={() => setState("ready")}
                onError={() => setState("failed")}
              />
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
