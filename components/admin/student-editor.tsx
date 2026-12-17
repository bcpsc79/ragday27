"use client";

import { useState, useTransition } from "react";
import type { Result } from "@/app/admin/actions";
import { Spinner } from "@/components/spinner";

type StudentInfo = {
  id: string;
  full_name: string;
  roll: string;
  section: string;
  student_id: string | null;
};

export function StudentEditor({
  student,
  action,
}: {
  student: StudentInfo;
  action: (data: FormData) => Promise<Result>;
}) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState({
    full_name: student.full_name,
    roll: student.roll,
    section: student.section,
    student_id: student.student_id ?? "",
  });
  const [result, setResult] = useState<Result | null>(null);
  const [pending, start] = useTransition();

  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  if (!open) {
    return (
      <button className="rd-admin-button" type="button" onClick={() => setOpen(true)}>
        Edit info
      </button>
    );
  }

  const save = () => {
    setResult(null);
    const data = new FormData();
    data.set("id", student.id);
    data.set("full_name", values.full_name.trim());
    data.set("roll", values.roll.trim());
    data.set("section", values.section.trim());
    data.set("student_id", values.student_id.trim());
    start(async () => {
      try {
        const answer = await action(data);
        setResult(answer);
        if (answer.ok) setOpen(false);
      } catch {
        setResult({ ok: false, message: "Something went wrong." });
      }
    });
  };

  return (
    <div className="rd-order-editor">
      {(["full_name", "roll", "section", "student_id"] as const).map((key) => (
        <div key={key} className="rd-order-editor__row">
          <label className="rd-order-editor__label" htmlFor={`se-${student.id}-${key}`}>
            {key === "full_name" ? "Name" : key === "student_id" ? "Student ID" : key === "roll" ? "Roll" : "Section"}
          </label>
          <input
            id={`se-${student.id}-${key}`}
            value={values[key]}
            onChange={set(key)}
            disabled={pending}
          />
        </div>
      ))}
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
            setValues({
              full_name: student.full_name,
              roll: student.roll,
              section: student.section,
              student_id: student.student_id ?? "",
            });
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
