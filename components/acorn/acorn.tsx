/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// Acorn components, ported to React from github.com/mozilla/lit-web-components.
// Markup, class names and icons follow the originals. Colors live in acorn.css.

import {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  useId,
} from "react";
import { RollText } from "@/components/home/roll-text";

const ICONS = {
  critical: [
    "M8 10.25A.875.875 0 1 1 8 12a.875.875 0 0 1 0-1.75M8 4a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 8 4",
    "M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0m0 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13",
  ],
  "warning-fill": [
    "M7.975 1c1.024 0 2.05.514 2.622 1.542l4.386 7.888c1.074 1.932-.24 4.34-2.446 4.454a88 88 0 0 1-9.035 0c-2.218-.114-3.556-2.497-2.487-4.443l4.33-7.885A2.97 2.97 0 0 1 7.975 1M8 10.25A.875.875 0 1 0 8 12a.875.875 0 0 0 0-1.75M8 5a.75.75 0 0 0-.75.75v2.5a.75.75 0 0 0 1.5 0v-2.5A.75.75 0 0 0 8 5",
  ],
};

export function MozIcon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg
      className="moz-icon"
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
    >
      {ICONS[name].map((d) => (
        <path d={d} fillRule="evenodd" clipRule="evenodd" key={d} />
      ))}
    </svg>
  );
}

export function MozError({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return (
    <div className="moz-error" id={id} role="alert">
      <MozIcon name="critical" />
      <span>{children}</span>
    </div>
  );
}

type InputTextProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  description?: string;
  error?: string;
};

export function MozInputText({
  label,
  description,
  error,
  required,
  ...input
}: InputTextProps) {
  const id = useId();
  const describedBy = [
    description ? `${id}-description` : "",
    error ? `${id}-error` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`moz-input-text${error ? " moz-has-error" : ""}`}>
      <span className="moz-label-wrapper">
        <label htmlFor={id}>
          {label}
          {required && (
            <span className="moz-label-required" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {description && (
          <span className="moz-description" id={`${id}-description`}>
            {description}
          </span>
        )}
      </span>
      <div className="moz-field">
        <input
          {...input}
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
        />
      </div>
      <MozError id={`${id}-error`}>{error}</MozError>
    </div>
  );
}

// moz-select, using the same field box as moz-input-text.
export function MozSelect({
  label,
  options,
  error,
  required,
  ...select
}: SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  options: (string | { value: string; label: string })[];
  error?: string;
}) {
  const id = useId();
  return (
    <div className={`moz-input-text${error ? " moz-has-error" : ""}`}>
      <span className="moz-label-wrapper">
        <label htmlFor={id}>
          {label}
          {required && (
            <span className="moz-label-required" aria-hidden="true">
              *
            </span>
          )}
        </label>
      </span>
      <div className="moz-field">
        <select
          {...select}
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        >
          {options.map((option) => {
            const item =
              typeof option === "string"
                ? { value: option, label: option }
                : option;
            return (
              <option value={item.value} key={item.value}>
                {item.label}
              </option>
            );
          })}
        </select>
      </div>
      <MozError id={`${id}-error`}>{error}</MozError>
    </div>
  );
}

type CheckboxProps = InputHTMLAttributes<HTMLInputElement> & {
  children: ReactNode;
  error?: string;
};

export function MozCheckbox({ children, error, ...input }: CheckboxProps) {
  const id = useId();
  return (
    <div className={`moz-checkbox${error ? " moz-has-error" : ""}`}>
      <label>
        <span className="moz-box">
          <input
            {...input}
            type="checkbox"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
          />
          <svg
            className="moz-check"
            width="11"
            height="9"
            viewBox="0 0 11 9"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M9.5 1 4 7.5 1 4.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span>{children}</span>
      </label>
      <MozError id={`${id}-error`}>{error}</MozError>
    </div>
  );
}

// moz-visual-picker with variant="radio". Native radios give arrow key support.
export function MozVisualPicker({
  legend,
  name,
  items,
  value,
  onChange,
  error,
  center = false,
}: {
  center?: boolean;
  legend: string;
  name: string;
  items: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const id = useId();
  return (
    <fieldset
      className={`moz-visual-picker${error ? " moz-has-error" : ""}${center ? " moz-visual-picker--center" : ""}`}
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <legend className="moz-sr-only">{legend}</legend>
      <div className="moz-options">
        {items.map((item) => (
          <label className="moz-item" key={item.value}>
            <input
              type="radio"
              name={name}
              value={item.value}
              checked={value === item.value}
              onChange={() => onChange(item.value)}
            />
            <span className="moz-indicator" aria-hidden="true" />
            <span className="moz-item-label">{item.label}</span>
          </label>
        ))}
      </div>
      <MozError id={`${id}-error`}>{error}</MozError>
    </fieldset>
  );
}

export function MozMessageBar({
  heading,
  success = false,
  children,
}: {
  heading: string;
  success?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`moz-message-bar${success ? " moz-message-bar--success" : ""}`}
      role="alert"
    >
      <div className="moz-icon-container">
        {success ? (
          <span aria-hidden="true">✓</span>
        ) : (
          <MozIcon name="warning-fill" />
        )}
      </div>
      <div className="moz-text-content">
        <strong>{heading}</strong>
        <span>{children}</span>
      </div>
    </div>
  );
}

export function MozButton({
  children,
  ...button
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: string }) {
  return (
    <button {...button} className="moz-button rd-btn-primary">
      <RollText>{children}</RollText>
    </button>
  );
}
