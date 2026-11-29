import "server-only";
import { after } from "next/server";
import { sendMail } from "./mail";
import { taka } from "./money";
import { createAdminClient } from "./supabase/admin";

// Every email the site sends is written here, in plain text.

/** Greeting, then the lines. Empty values drop their line, "" keeps a gap. */
const body = (name: string, ...lines: (string | false | undefined)[]) =>
  [`Hi ${name},`, "", ...lines]
    .filter((line) => typeof line === "string")
    .join("\n");

/** A line pointing at a page, left out while the site address is not set. */
const link = (label: string, path: string) => {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  return site && `\n${label}: ${site}${path}`;
};

/** Runs after the response is sent, so nobody waits for the mail server. */
function later(what: string, task: () => Promise<unknown>) {
  after(async () => {
    try {
      await task();
    } catch (error) {
      console.error(
        `Email "${what}" failed`,
        error instanceof Error ? error.message : error,
      );
    }
  });
}

/** Staff addresses live in Supabase Auth, which only the secret key can read. */
async function staffEmails(ids: string[]) {
  const { auth } = createAdminClient();
  const found = await Promise.all(ids.map((id) => auth.admin.getUserById(id)));
  return found.flatMap(({ data, error }) => {
    if (error) console.error("Staff email lookup failed", error.message);
    return data.user?.email ?? [];
  });
}

async function staffMember(id: string) {
  const { data, error } = await createAdminClient()
    .from("profiles")
    .select("full_name")
    .eq("id", id)
    .single();
  if (error) throw new Error(error.message);
  return { name: data.full_name as string, to: await staffEmails([id]) };
}

async function admins() {
  const { data, error } = await createAdminClient()
    .from("profiles")
    .select("id")
    .eq("role", "admin")
    .eq("active", true);
  if (error) throw new Error(error.message);
  return staffEmails(data.map((admin) => admin.id as string));
}

export type NewRegistration = {
  full_name: string;
  section: string;
  roll: string;
  phone: string;
  email: string;
  shirt_size: string;
} & (
  | { payment_method: "cash"; pay_to: string }
  | {
      payment_method: "bkash";
      bkash_number: string;
      payment_ref: string | null;
    }
);

/**
 * Tells the student we have their registration, and tells whoever has to
 * approve it: the admins for bKash, the chosen person for cash.
 */
export function registrationReceived(student: NewRegistration) {
  later("Registration received", async () => {
    const { data: settings, error } = await createAdminClient()
      .from("settings")
      .select("fee")
      .single();
    if (error) throw new Error(error.message);
    const fee = taka(settings.fee);
    const details = [
      `Name: ${student.full_name}`,
      `Section: ${student.section}`,
      `Roll: ${student.roll}`,
      `Phone: ${student.phone}`,
      `Email: ${student.email}`,
      `Shirt size: ${student.shirt_size}`,
    ];
    const toStudent = (...lines: string[]) =>
      sendMail({
        to: [student.email],
        subject: "Rag Day 27: registration received",
        text: body(
          student.full_name,
          "We got your Rag Day 27 registration.",
          ...lines,
        ),
        category: "Registration received",
      });

    if (student.payment_method === "cash") {
      const payee = await staffMember(student.pay_to);
      await Promise.all([
        toStudent(
          `Now hand ${fee} in cash to ${payee.name}. We email you once it's received.`,
        ),
        sendMail({
          to: payee.to,
          subject: "Rag Day 27: cash to receive",
          text: body(
            payee.name,
            `A student chose to pay you ${fee} in cash.`,
            "",
            ...details,
            "",
            "Once you have the money, press Received on the Cash page.",
            link("Cash page", "/admin/cash"),
          ),
          category: "Cash to receive",
        }),
      ]);
      return;
    }

    await Promise.all([
      toStudent(
        `An admin will check your bKash payment of ${fee}, then email you.`,
      ),
      admins().then((to) =>
        sendMail({
          to,
          subject: "Rag Day 27: payment waiting for approval",
          text: body(
            "admin",
            "A bKash payment is waiting for your approval.",
            "",
            ...details,
            `Fee: ${fee}`,
            `Paid from: ${student.bkash_number}`,
            student.payment_ref
              ? `Transaction ID: ${student.payment_ref}`
              : undefined,
            link("Students page", "/admin/students"),
          ),
          category: "Payment approval needed",
        }),
      ),
    ]);
  });
}

/**
 * Tells a student their payment was approved or rejected. Awaited, and returns
 * a sentence saying what happened, so the admin sees it.
 */
export async function paymentOutcome(student: {
  full_name: string;
  email: string;
  payment_status: string;
  payment_note: string;
}) {
  const approved = student.payment_status === "paid";
  const outcome = approved ? "approved" : "rejected";
  const sent = await sendMail({
    to: [student.email],
    subject: `Rag Day 27: registration ${outcome}`,
    text: body(
      student.full_name,
      `Your Rag Day 27 registration is ${outcome}.`,
      !approved && student.payment_note
        ? `Reason: ${student.payment_note}`
        : undefined,
    ),
    category: `Registration ${outcome}`,
  });
  if (sent === "off") return "";
  return sent === "sent"
    ? `Email sent to ${student.email}.`
    : "Email failed to send. Use “Email again” to retry.";
}

export function expenseSubmitted(expense: {
  manager: string;
  title: string;
  category: string;
  amount: number;
  spent_on: string;
}) {
  later("Expense approval needed", async () =>
    sendMail({
      to: await admins(),
      subject: "Rag Day 27: expense waiting for approval",
      text: body(
        "admin",
        `${expense.manager} added an expense that needs your approval.`,
        "",
        `Spent on: ${expense.title}`,
        `Category: ${expense.category}`,
        `Amount: ${taka(expense.amount)}`,
        `Date: ${expense.spent_on}`,
        link("Expenses page", "/admin/expenses"),
      ),
      category: "Expense approval needed",
    }),
  );
}

export function expenseReviewed(expense: {
  manager_id: string;
  title: string;
  amount: number;
  status: string;
  review_note: string;
}) {
  later("Expense reviewed", async () => {
    const manager = await staffMember(expense.manager_id);
    return sendMail({
      to: manager.to,
      subject: `Rag Day 27: expense ${expense.status}`,
      text: body(
        manager.name,
        `Your expense "${expense.title}" for ${taka(expense.amount)} was ${expense.status}.`,
        expense.review_note ? `Note: ${expense.review_note}` : undefined,
        link("Expenses page", "/admin/expenses"),
      ),
      category: `Expense ${expense.status}`,
    });
  });
}

/** A negative amount is money the manager handed back. */
export function moneyRecorded(entry: {
  manager_id: string;
  amount: number;
  note: string;
}) {
  later("Money recorded", async () => {
    const manager = await staffMember(entry.manager_id);
    return sendMail({
      to: manager.to,
      subject: "Rag Day 27: money recorded",
      text: body(
        manager.name,
        entry.amount > 0
          ? `The admin recorded ${taka(entry.amount)} given to you.`
          : `The admin recorded ${taka(-entry.amount)} handed back by you.`,
        entry.note ? `Note: ${entry.note}` : undefined,
        link("Admin page", "/admin"),
      ),
      category: "Money recorded",
    });
  });
}

/** The password is never emailed. */
export function accountCreated(account: {
  full_name: string;
  email: string;
  role: string;
}) {
  later("Account created", () =>
    sendMail({
      to: [account.email],
      subject: "Rag Day 27: your team account",
      text: body(
        account.full_name,
        `A Rag Day 27 ${account.role} account was made for this email.`,
        "Ask the admin who made it for your password.",
        link("Sign in", "/auth/login"),
      ),
      category: "Account created",
    }),
  );
}
