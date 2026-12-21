"use client";

import { Tag } from "@/components/admin/parts";
import { time } from "@/lib/money";
import {
  keyOf,
  standing,
  type Line,
  type PaymentStatus,
  type Student,
  type Supplied,
} from "@/lib/supply";
import type { Me } from "./use-supply";

const STATUS: Record<PaymentStatus, string> = {
  paid: "paid",
  unpaid: "unpaid",
  submitted: "to check",
  rejected: "rejected",
};

const detail = (line: Line) =>
  [line.size, line.style, line.qty > 1 ? `x${line.qty}` : null]
    .filter(Boolean)
    .join(", ");

export function StudentCard({
  student,
  supplied,
  me,
  onGive,
  onUndo,
  onCollect,
}: {
  student: Student;
  supplied: Supplied;
  me: Me;
  onGive: (student: Student, lines: Line[], allowUnpaid: boolean) => void;
  onUndo: (student: Student, line: Line) => void;
  onCollect: (student: Student, delta: number) => void;
}) {
  const { remaining, complete, payable } = standing(student, supplied);
  // Only an admin can hand out to a student who has not paid.
  const override = !payable && me.admin;

  const give = (lines: Line[]) => {
    if (
      override &&
      !window.confirm(`${student.name} has not paid. Give anyway?`)
    ) {
      return;
    }
    onGive(student, lines, override);
  };

  return (
    <article
      className="rd-supply-card"
      data-state={complete ? "done" : payable ? "open" : "blocked"}
    >
      <header className="rd-supply-head">
        <div>
          <strong>{student.name}</strong>
          {student.nickname && <span> ({student.nickname})</span>}
          <p>
            Section {student.section}, roll {student.roll}
            {student.student_id && `, ID ${student.student_id}`}
          </p>
        </div>
        <Tag>{STATUS[student.status]}</Tag>
      </header>

      {student.payment_note && (
        <p className="rd-supply-note" role="note">
          Note: {student.payment_note}
        </p>
      )}

      {student.items.length === 0 ? (
        <p>This student ordered nothing to collect.</p>
      ) : (
        <ul className="rd-supply-items">
          {student.items.map((line) => {
            const given = supplied[keyOf(student.id, line.item)];
            return (
              <li key={line.item} data-given={given ? "yes" : "no"}>
                <div>
                  <strong>{line.name}</strong>
                  {detail(line) && <p>{detail(line)}</p>}
                  {given && (
                    <p className="rd-supply-by">
                      Given by {given.by}, {time(given.at)}
                      {given.override && ", paid later"}
                    </p>
                  )}
                </div>
                {given ? (
                  <button
                    type="button"
                    className="rd-admin-button"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Take back ${line.name} from ${student.name}?`,
                        )
                      ) {
                        onUndo(student, line);
                      }
                    }}
                  >
                    Undo
                  </button>
                ) : payable || override ? (
                  <button
                    type="button"
                    className="rd-admin-button rd-admin-button--solid rd-supply-give"
                    onClick={() => give([line])}
                  >
                    {override ? "Give anyway" : "Give"}
                  </button>
                ) : (
                  <button type="button" className="rd-admin-button" disabled>
                    Unpaid
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {complete ? (
        <p className="rd-supply-done">Everything has been given.</p>
      ) : (
        remaining.length > 1 &&
        (payable || override) && (
          <button
            type="button"
            className="rd-admin-button rd-supply-all"
            onClick={() => give(remaining)}
          >
            {override ? "Give all anyway" : "Give all"} ({remaining.length})
          </button>
        )
      )}

      {student.status === "paid" &&
        student.paid_amount != null &&
        student.total_due != null &&
        student.paid_amount !== student.total_due && (
          <div className="rd-supply-money">
            {student.paid_amount < student.total_due ? (
              <>
                <span>
                  Owes ৳{student.total_due - student.paid_amount}
                </span>
                <button
                  type="button"
                  className="rd-admin-button rd-admin-button--solid"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Collect ৳${student.total_due! - student.paid_amount!} from ${student.name}?`,
                      )
                    ) {
                      onCollect(
                        student,
                        student.total_due! - student.paid_amount!,
                      );
                    }
                  }}
                >
                  Collected
                </button>
              </>
            ) : (
              <>
                <span>
                  Change: ৳{student.paid_amount - student.total_due}
                </span>
                <button
                  type="button"
                  className="rd-admin-button rd-admin-button--solid"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Give ৳${student.paid_amount! - student.total_due!} change to ${student.name}?`,
                      )
                    ) {
                      onCollect(
                        student,
                        student.total_due! - student.paid_amount!,
                      );
                    }
                  }}
                >
                  Change given
                </button>
              </>
            )}
          </div>
        )}
    </article>
  );
}
