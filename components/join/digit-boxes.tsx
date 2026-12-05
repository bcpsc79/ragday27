"use client";

import { type ClipboardEvent, type KeyboardEvent, useId, useRef } from "react";
import { MozError } from "@/components/acorn/acorn";

const LENGTH = 6;

type Props = {
  label: string;
  description?: string;
  /** Digits typed so far, without gaps. */
  value: string;
  onChange: (value: string) => void;
  error?: string;
  /** Put on the first box, so a failed submit can focus it. */
  name: string;
};

/** A row of single digit boxes, like a one time code. */
export function DigitBoxes({
  label,
  description,
  value,
  onChange,
  error,
  name,
}: Props) {
  const id = useId();
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const digits = (value ?? "").split("");

  const focus = (index: number) =>
    boxes.current[Math.max(0, Math.min(index, LENGTH - 1))]?.focus();

  const type = (index: number, text: string) => {
    const typed = text.replace(/\D/g, "").slice(-1);
    if (!typed) return;
    const next = [...digits];
    if (index < next.length) next[index] = typed;
    else next.push(typed);
    onChange(next.join(""));
    focus(Math.min(index, next.length - 1) + 1);
  };

  const press = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace") {
      event.preventDefault();
      if (digits[index] !== undefined) {
        onChange(digits.filter((_, i) => i !== index).join(""));
      } else if (index > 0) {
        onChange(digits.filter((_, i) => i !== index - 1).join(""));
        focus(index - 1);
      }
    } else if (event.key === "ArrowLeft") {
      focus(index - 1);
    } else if (event.key === "ArrowRight") {
      focus(index + 1);
    }
  };

  const paste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, LENGTH);
    if (!pasted) return;
    onChange(pasted);
    focus(pasted.length);
  };

  return (
    <div
      className={`moz-input-text rd-otp${error ? " moz-has-error" : ""}`}
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <span className="moz-label-wrapper">
        <span id={`${id}-label`} className="rd-otp__label">
          {label}
          <span className="moz-label-required" aria-hidden="true">
            *
          </span>
        </span>
        {description && <span className="moz-description">{description}</span>}
      </span>
      <div className="rd-otp__boxes">
        {Array.from({ length: LENGTH }, (_, i) => (
          <div className="moz-field rd-otp__box" key={i}>
            <input
              ref={(el) => {
                boxes.current[i] = el;
              }}
              name={i === 0 ? name : undefined}
              value={digits[i] ?? ""}
              inputMode="numeric"
              autoComplete="off"
              aria-label={`${label}, digit ${i + 1} of ${LENGTH}`}
              aria-invalid={error ? true : undefined}
              onChange={(e) => type(i, e.target.value)}
              onKeyDown={(e) => press(i, e)}
              onPaste={paste}
              onFocus={(e) => e.target.select()}
            />
          </div>
        ))}
      </div>
      <MozError id={`${id}-error`}>{error}</MozError>
    </div>
  );
}
