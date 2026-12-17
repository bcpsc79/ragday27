"use client";

import { useState, useTransition } from "react";
import type { Result } from "@/app/admin/actions";
import { updateOrderSizes } from "@/app/admin/actions";
import { form } from "@/components/join/content";
import { Spinner } from "@/components/spinner";

const SIZES = form.shirt.sizes;

type SizedLine = { id: string; name: string; size: string | null };

export function OrderEditor({
  registrationId,
  lines,
  whiteShirtSize,
}: {
  registrationId: string;
  lines: SizedLine[];
  whiteShirtSize: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [sizes, setSizes] = useState<Record<string, string>>(
    Object.fromEntries(lines.map((l) => [l.id, l.size ?? ""])),
  );
  const [shirtSize, setShirtSize] = useState(whiteShirtSize ?? "");
  const [result, setResult] = useState<Result | null>(null);
  const [pending, start] = useTransition();

  const hasWhiteShirt = whiteShirtSize !== null;
  if (!lines.length && !hasWhiteShirt) return null;

  if (!open) {
    return (
      <button className="rd-admin-button" type="button" onClick={() => setOpen(true)}>
        Edit sizes
      </button>
    );
  }

  const save = () => {
    setResult(null);
    const data = new FormData();
    data.set("id", registrationId);
    data.set(
      "items",
      JSON.stringify(lines.map((l) => ({ itemId: l.id, size: sizes[l.id] ?? "" }))),
    );
    if (hasWhiteShirt) data.set("white_shirt_size", shirtSize);
    start(async () => {
      try {
        const answer = await updateOrderSizes(data);
        setResult(answer);
        if (answer.ok) setOpen(false);
      } catch {
        setResult({ ok: false, message: "Something went wrong." });
      }
    });
  };

  return (
    <div className="rd-order-editor">
      {lines.map((line) => (
        <div key={line.id} className="rd-order-editor__row">
          <span className="rd-order-editor__label">{line.name}</span>
          <select
            value={sizes[line.id] ?? ""}
            onChange={(e) => setSizes((prev) => ({ ...prev, [line.id]: e.target.value }))}
            disabled={pending}
          >
            <option value="">—</option>
            {SIZES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      ))}
      {hasWhiteShirt && (
        <div className="rd-order-editor__row">
          <span className="rd-order-editor__label">White shirt</span>
          <select value={shirtSize} onChange={(e) => setShirtSize(e.target.value)} disabled={pending}>
            <option value="">—</option>
            {SIZES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      )}
      <div className="rd-order-editor__actions">
        <button
          className="rd-admin-button rd-admin-button--solid"
          type="button"
          onClick={save}
          disabled={pending}
        >
          {pending ? <Spinner label="Saving" className="scaling-squares-spinner--small" /> : "Save"}
        </button>
        <button
          className="rd-admin-button"
          type="button"
          onClick={() => {
            setOpen(false);
            setResult(null);
          }}
          disabled={pending}
        >
          Cancel
        </button>
        {result && (
          <span className={result.ok ? undefined : "rd-admin-result--error"}>
            {result.message}
          </span>
        )}
      </div>
    </div>
  );
}
