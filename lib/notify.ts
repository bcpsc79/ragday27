import "server-only";
import { after } from "next/server";
import { sendMail } from "./mail";
import { buildEmail } from "./email-template";
import { taka } from "./money";
import { createAdminClient } from "./supabase/admin";

// Every email the site sends is written here.

/** Plain-text fallback body: greeting + blank line + lines. */
const textBody = (name: string, ...lines: (string | false | undefined)[]) =>
  [`Hi ${name},`, "", ...lines]
    .filter((line) => typeof line === "string")
    .join("\n");

/** A line pointing at a page, left out while the site address is not set. */
const link = (label: string, path: string) => {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  return site && `\n${label}: ${site}${path}`;
};

const siteUrl = () =>
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ?? "#";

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

    const detailsText = [
      `Name: ${student.full_name}`,
      `Section: ${student.section}`,
      `Roll: ${student.roll}`,
      `Phone: ${student.phone}`,
      `Email: ${student.email}`,
      `Shirt size: ${student.shirt_size}`,
    ];

    const detailsHtml = `
      <table style="margin:16px auto;border-collapse:collapse;font-family:'Open Sans',Arial,sans-serif;font-size:14px;color:#2f3337">
        <tr><td style="padding:4px 12px 4px 0;color:#515559;white-space:nowrap">Name</td><td style="padding:4px 0"><strong>${student.full_name}</strong></td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#515559;white-space:nowrap">Section</td><td style="padding:4px 0">${student.section}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#515559;white-space:nowrap">Roll</td><td style="padding:4px 0">${student.roll}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#515559;white-space:nowrap">Phone</td><td style="padding:4px 0">${student.phone}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#515559;white-space:nowrap">Email</td><td style="padding:4px 0">${student.email}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#515559;white-space:nowrap">Shirt size</td><td style="padding:4px 0">${student.shirt_size}</td></tr>
      </table>`;

    const toStudent = (bodyLine: string, bodyHtml: string) =>
      sendMail({
        to: [student.email],
        subject: "Rag Day 27: registration received",
        text: textBody(student.full_name, "We got your Rag Day 27 registration.", bodyLine),
        html: buildEmail({
          headline: `Hi ${student.full_name}, we got your registration`,
          body: `We received your Rag Day 27 registration.<br>${bodyHtml}`,
          ctaLabel: "View portal",
          ctaUrl: siteUrl(),
          footerNote: "You are receiving this email because you registered for Rag Day 27.",
        }),
        category: "Registration received",
      });

    if (student.payment_method === "cash") {
      const payee = await staffMember(student.pay_to);
      await Promise.all([
        toStudent(
          `Now hand ${fee} in cash to ${payee.name}. We email you once it's received.`,
          `Now hand <strong>${fee}</strong> in cash to <strong>${payee.name}</strong>. We will email you once it's received.`,
        ),
        sendMail({
          to: payee.to,
          subject: "Rag Day 27: cash to receive",
          text: textBody(
            payee.name,
            `A student chose to pay you ${fee} in cash.`,
            "",
            ...detailsText,
            "",
            "Once you have the money, press Received on the Cash page.",
            link("Cash page", "/admin/cash"),
          ),
          html: buildEmail({
            headline: `Hi ${payee.name}, cash payment incoming`,
            body: `A student chose to pay you <strong>${fee}</strong> in cash.${detailsHtml}Once you have the money, mark it as received on the Cash page.`,
            ctaLabel: "Open Cash page",
            ctaUrl: `${siteUrl()}/admin/cash`,
            footerNote: "You are receiving this email because you are a Rag Day 27 team member.",
          }),
          category: "Cash to receive",
        }),
      ]);
      return;
    }

    await Promise.all([
      toStudent(
        `An admin will check your bKash payment of ${fee}, then email you.`,
        `An admin will check your bKash payment of <strong>${fee}</strong> and email you once verified.`,
      ),
      admins().then((to) =>
        sendMail({
          to,
          subject: "Rag Day 27: payment waiting for approval",
          text: textBody(
            "admin",
            "A bKash payment is waiting for your approval.",
            "",
            ...detailsText,
            `Fee: ${fee}`,
            `Paid from: ${student.bkash_number}`,
            student.payment_ref
              ? `Transaction ID: ${student.payment_ref}`
              : undefined,
            link("Students page", "/admin/students"),
          ),
          html: buildEmail({
            headline: "A bKash payment needs your approval",
            body: `A student has submitted a bKash payment of <strong>${fee}</strong> waiting for your review.${detailsHtml}
              <span style="color:#515559;font-size:13px">Paid from: ${student.bkash_number}${student.payment_ref ? ` &nbsp;|&nbsp; Txn ID: ${student.payment_ref}` : ""}</span>`,
            ctaLabel: "Review on Students page",
            ctaUrl: `${siteUrl()}/admin/students`,
            footerNote: "You are receiving this email because you are a Rag Day 27 admin.",
          }),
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
    text: textBody(
      student.full_name,
      `Your Rag Day 27 registration is ${outcome}.`,
      !approved && student.payment_note
        ? `Reason: ${student.payment_note}`
        : undefined,
    ),
    html: buildEmail({
      headline: approved
        ? `Congratulations ${student.full_name}, you're in`
        : `Hi ${student.full_name}, your registration was ${outcome}`,
      body: approved
        ? `Your Rag Day 27 registration has been <strong>approved</strong>. We look forward to seeing you there.`
        : `Your Rag Day 27 registration was <strong>rejected</strong>.${student.payment_note ? `<br><span style="color:#515559">Reason: ${student.payment_note}</span>` : ""}`,
      ctaLabel: "Go to portal",
      ctaUrl: siteUrl(),
      footerNote: "You are receiving this email because you registered for Rag Day 27.",
    }),
    category: `Registration ${outcome}`,
  });
  if (sent === "off") return "";
  return sent === "sent"
    ? `Email sent to ${student.email}.`
    : `Email failed to send. Use "Email again" to retry.`;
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
      text: textBody(
        "admin",
        `${expense.manager} added an expense that needs your approval.`,
        "",
        `Spent on: ${expense.title}`,
        `Category: ${expense.category}`,
        `Amount: ${taka(expense.amount)}`,
        `Date: ${expense.spent_on}`,
        link("Expenses page", "/admin/expenses"),
      ),
      html: buildEmail({
        headline: "An expense needs your approval",
        body: `<strong>${expense.manager}</strong> submitted an expense that needs your review.<br><br>
          <table style="margin:0 auto;border-collapse:collapse;font-family:'Open Sans',Arial,sans-serif;font-size:14px;color:#2f3337">
            <tr><td style="padding:4px 12px 4px 0;color:#515559;white-space:nowrap">Title</td><td style="padding:4px 0"><strong>${expense.title}</strong></td></tr>
            <tr><td style="padding:4px 12px 4px 0;color:#515559;white-space:nowrap">Category</td><td style="padding:4px 0">${expense.category}</td></tr>
            <tr><td style="padding:4px 12px 4px 0;color:#515559;white-space:nowrap">Amount</td><td style="padding:4px 0"><strong>${taka(expense.amount)}</strong></td></tr>
            <tr><td style="padding:4px 12px 4px 0;color:#515559;white-space:nowrap">Date</td><td style="padding:4px 0">${expense.spent_on}</td></tr>
          </table>`,
        ctaLabel: "Review on Expenses page",
        ctaUrl: `${siteUrl()}/admin/expenses`,
        footerNote: "You are receiving this email because you are a Rag Day 27 admin.",
      }),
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
      text: textBody(
        manager.name,
        `Your expense "${expense.title}" for ${taka(expense.amount)} was ${expense.status}.`,
        expense.review_note ? `Note: ${expense.review_note}` : undefined,
        link("Expenses page", "/admin/expenses"),
      ),
      html: buildEmail({
        headline: `Hi ${manager.name}, your expense was ${expense.status}`,
        body: `Your expense <strong>${expense.title}</strong> for <strong>${taka(expense.amount)}</strong> was <strong>${expense.status}</strong>.${expense.review_note ? `<br><span style="color:#515559">Note: ${expense.review_note}</span>` : ""}`,
        ctaLabel: "View Expenses page",
        ctaUrl: `${siteUrl()}/admin/expenses`,
        footerNote: "You are receiving this email because you are a Rag Day 27 team member.",
      }),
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
    const description =
      entry.amount > 0
        ? `The admin recorded <strong>${taka(entry.amount)}</strong> given to you.`
        : `The admin recorded <strong>${taka(-entry.amount)}</strong> handed back by you.`;
    const descriptionText =
      entry.amount > 0
        ? `The admin recorded ${taka(entry.amount)} given to you.`
        : `The admin recorded ${taka(-entry.amount)} handed back by you.`;
    return sendMail({
      to: manager.to,
      subject: "Rag Day 27: money recorded",
      text: textBody(
        manager.name,
        descriptionText,
        entry.note ? `Note: ${entry.note}` : undefined,
        link("Admin page", "/admin"),
      ),
      html: buildEmail({
        headline: `Hi ${manager.name}, a money record was added`,
        body: `${description}${entry.note ? `<br><span style="color:#515559">Note: ${entry.note}</span>` : ""}`,
        ctaLabel: "View admin page",
        ctaUrl: `${siteUrl()}/admin`,
        footerNote: "You are receiving this email because you are a Rag Day 27 team member.",
      }),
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
      text: textBody(
        account.full_name,
        `A Rag Day 27 ${account.role} account was made for this email.`,
        "Ask the admin who made it for your password.",
        link("Sign in", "/auth/login"),
      ),
      html: buildEmail({
        headline: `Hi ${account.full_name}, your account is ready`,
        body: `A Rag Day 27 <strong>${account.role}</strong> account was created for this email address.<br>Ask the admin who set it up for your password, then sign in to get started.`,
        ctaLabel: "Sign in",
        ctaUrl: `${siteUrl()}/auth/login`,
        footerNote: "You are receiving this email because a Rag Day 27 account was created for you.",
      }),
      category: "Account created",
    }),
  );
}
