"use client";

import { logout } from "@/app/student/actions";
import { MozButton } from "@/components/acorn/acorn";
import { day, taka } from "@/lib/money";
import type { Portal } from "@/lib/student";

function standing(p: Portal) {
  switch (p.status) {
    case "paid":
      return {
        color: "green",
        title: "You're in",
        text: `Your payment is approved${p.paidAt ? ` on ${day(p.paidAt)}` : ""}. See you on 15 December.`,
      };
    case "submitted":
      return {
        color: "yellow",
        title: "We're checking your payment",
        text: "An admin is matching your bKash payment. You get an email as soon as it is done.",
      };
    case "rejected":
      return {
        color: "red",
        title: "Registration rejected",
        text: p.note
          ? `Reason: ${p.note}`
          : "Ask the Rag Day team why, then register again if you need to.",
      };
    default:
      return p.method === "cash"
        ? {
            color: "yellow",
            title: "Waiting for your cash",
            text: `Hand ${p.total ? taka(p.total) : "the amount"} in cash to ${p.payTo ?? "the person you chose"}. You get an email once it is received.`,
          }
        : {
            color: "yellow",
            title: "Payment not received yet",
            text: "We have not matched a payment to your registration yet.",
          };
  }
}

export function StudentPortal({
  portal: p,
  children,
}: {
  portal: Portal;
  /** The photo upload and list, which come first on the page. */
  children?: React.ReactNode;
}) {
  const now = standing(p);
  const first = p.name.split(" ")[0];

  return (
    <div className="rd-student">
      <div className="rd-student__head">
        <h1>Hi {first}</h1>
        <form className="rd-student__out" action={logout}>
          <MozButton type="submit">Sign out</MozButton>
        </form>
      </div>

      {children}

      <div className="rd-student__details">

      <section className={`rd-join-panel rd-join-panel--${now.color}`}>
        <h2 className="rd-join-panel__title">{now.title}</h2>
        <p>{now.text}</p>
      </section>

      <section className="rd-join-panel rd-join-panel--blue">
        <h2 className="rd-join-panel__title">Your registration</h2>
        <ul className="rd-student__list">
          <li className="rd-student__row">
            <span>Name</span>
            <span>{p.name}</span>
          </li>
          <li className="rd-student__row">
            <span>Section</span>
            <span>{p.section}</span>
          </li>
          <li className="rd-student__row">
            <span>Roll</span>
            <span>{p.roll}</span>
          </li>
          <li className="rd-student__row">
            <span>ID number</span>
            <span>{p.studentId}</span>
          </li>
          <li className="rd-student__row">
            <span>Registered</span>
            <span>{day(p.registeredAt)}</span>
          </li>
        </ul>
      </section>

      {p.lines.length > 0 && (
        <section className="rd-join-panel rd-join-panel--green">
          <h2 className="rd-join-panel__title">
            {p.status === "paid" ? "What you collect on the day" : "Your order"}
          </h2>
          <ul className="rd-student__list">
            {p.lines.map((line) => (
              <li className="rd-student__row" key={line.item}>
                <span>
                  {[line.name, line.style, line.size && `size ${line.size}`]
                    .filter(Boolean)
                    .join(", ")}
                  {line.qty > 1 ? ` x ${line.qty}` : ""}
                </span>
                <span className={line.given ? "rd-student__done" : undefined}>
                  {line.given ? "Collected" : "Not collected"}
                </span>
              </li>
            ))}
            {p.total !== null && (
              <li className="rd-student__row rd-student__row--total">
                <span>Total</span>
                <span>{taka(p.total)}</span>
              </li>
            )}
          </ul>
        </section>
      )}

      </div>
    </div>
  );
}
