"use client";

import { FormEvent, ReactNode, useState, useTransition } from "react";
import type { Result } from "@/app/admin/actions";
import { Spinner } from "@/components/spinner";
import { IMAGE_TOO_BIG, MAX_IMAGE_BYTES } from "@/lib/images";

/**
 * Form that runs a server action and shows its answer. Inputs keep their
 * values when the action refuses. A button's data-confirm asks first.
 */
export function ActionForm({
  action,
  reset = false,
  onDone,
  className = "rd-admin-inline",
  children,
}: {
  action: (data: FormData) => Promise<Result>;
  reset?: boolean;
  /** Runs after the action succeeds, for example to close the form. */
  onDone?: () => void;
  className?: string;
  children: ReactNode;
}) {
  const [result, setResult] = useState<Result | null>(null);
  const [pending, start] = useTransition();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const button = (e.nativeEvent as SubmitEvent).submitter;
    const question = button?.dataset.confirm;
    if (question && !window.confirm(question)) return;
    const data = new FormData(form, button);
    // A file this big would be refused before the action could answer.
    const tooBig = [...data.values()].some(
      (value) => value instanceof File && value.size > MAX_IMAGE_BYTES,
    );
    if (tooBig) {
      setResult({ ok: false, message: IMAGE_TOO_BIG });
      return;
    }
    setResult(null);
    start(async () => {
      try {
        const answer = await action(data);
        setResult(answer);
        if (answer.ok && reset) form.reset();
        if (answer.ok) onDone?.();
      } catch {
        setResult({ ok: false, message: "Something went wrong. Try again." });
      }
    });
  };

  return (
    <form className={className} onSubmit={submit}>
      <fieldset disabled={pending}>{children}</fieldset>
      <p
        className={`rd-admin-result${result && !result.ok ? " rd-admin-result--error" : ""}`}
        role="status"
      >
        {pending ? (
          <Spinner label="Working" className="scaling-squares-spinner--small" />
        ) : (
          result?.message
        )}
      </p>
    </form>
  );
}
