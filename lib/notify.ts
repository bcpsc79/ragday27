import "server-only";
import { after } from "next/server";
import { sendMail } from "./mail";
import { buildEmail } from "./email-template";
import { taka } from "./money";
import { createAdminClient } from "./supabase/admin";
import { studentLink } from "./student";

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

/** One registration's order, as place_order and registration_order return it. */
export type OrderSummary = {
  gender: "boy" | "girl" | null;
  fee: number | null;
  white_shirt_size: string | null;
  white_shirt_price: number | null;
  total: number | null;
  lines: {
    name: string;
    style: string | null;
    size: string | null;
    qty: number;
    unit_price: number;
  }[];
};

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

/** What the student pays for, one row each: label and amount. Empty for old registrations. */
function orderRows(order?: OrderSummary | null) {
  if (!order || order.total === null || order.fee === null) return [];
  const rows: [string, string][] = [
    ["Fee, food included", taka(order.fee)],
  ];
  if (order.white_shirt_size) {
    rows.push([
      `White shirt, size ${order.white_shirt_size}`,
      taka(order.white_shirt_price ?? 0),
    ]);
  }
  for (const l of order.lines) {
    const what = [l.name, l.style, l.size && `size ${l.size}`]
      .filter(Boolean)
      .join(", ");
    rows.push([
      `${what}, ${l.qty} x ${taka(l.unit_price)}`,
      taka(l.qty * l.unit_price),
    ]);
  }
  rows.push(["Total", taka(order.total)]);
  return rows;
}

/** Plain text lines for an email. */
const orderText = (order?: OrderSummary | null) => {
  const rows = orderRows(order);
  return rows.length
    ? ["", "Your order:", ...rows.map(([label, amount]) => `${label}: ${amount}`)]
    : [];
};

/** The same order as a small table. Empty for old registrations. */
const orderHtml = (order?: OrderSummary | null) => {
  const rows = orderRows(order);
  if (!rows.length) return "";
  const cell = "padding:4px 12px 4px 0;";
  return `
      <table style="margin:16px auto;border-collapse:collapse;font-family:'Open Sans',Arial,sans-serif;font-size:14px;color:#2f3337">
        ${rows
          .map(([label, amount], i) => {
            const last = i === rows.length - 1;
            const open = last ? "<strong>" : "";
            const close = last ? "</strong>" : "";
            return `<tr><td style="${cell}">${open}${escapeHtml(label)}${close}</td><td style="padding:4px 0;text-align:right;white-space:nowrap">${open}${amount}${close}</td></tr>`;
          })
          .join("")}
      </table>`;
};

/** Where the student's own page is, for the plain text part of an email. */
const pageText = (page: string | null) =>
  page
    ? [
        "",
        "See where you stand any time (this link works for 30 days):",
        page,
      ]
    : [];

/** The same idea for the designed email, under the button. */
const pageNote = (page: string | null) =>
  page
    ? `<br><span style="color:#515559;font-size:13px">The button signs you in to your own page for 30 days. After that, use Student login with your roll and ID number.</span>`
    : "";

export type NewRegistration = {
  full_name: string;
  section: string;
  roll: string;
  student_id: string;
  phone: string;
  email: string;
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
export function registrationReceived(
  student: NewRegistration,
  order: OrderSummary,
) {
  later("Registration received", async () => {
    // What this student owes, worked out by the database, not the old flat fee.
    const fee = taka(order.total ?? 0);

    const detailsText = [
      `Name: ${student.full_name}`,
      `Section: ${student.section}`,
      `Roll: ${student.roll}`,
      `ID number: ${student.student_id}`,
      `Phone: ${student.phone}`,
      `Email: ${student.email}`,
      `Gender: ${order.gender}`,
      ...orderText(order),
    ];

    const detailsHtml = `
      <table style="margin:16px auto;border-collapse:collapse;font-family:'Open Sans',Arial,sans-serif;font-size:14px;color:#2f3337">
        <tr><td style="padding:4px 12px 4px 0;color:#515559;white-space:nowrap">Name</td><td style="padding:4px 0"><strong>${student.full_name}</strong></td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#515559;white-space:nowrap">Section</td><td style="padding:4px 0">${student.section}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#515559;white-space:nowrap">Roll</td><td style="padding:4px 0">${student.roll}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#515559;white-space:nowrap">ID number</td><td style="padding:4px 0">${student.student_id}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#515559;white-space:nowrap">Phone</td><td style="padding:4px 0">${student.phone}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#515559;white-space:nowrap">Email</td><td style="padding:4px 0">${student.email}</td></tr>
      </table>${orderHtml(order)}`;

    const page = studentLink(student.student_id);
    const toStudent = (bodyLine: string, bodyHtml: string) =>
      sendMail({
        to: [student.email],
        subject: "Rag Day 27: registration received",
        text: textBody(
          student.full_name,
          "We got your Rag Day 27 registration.",
          bodyLine,
          ...orderText(order),
          ...pageText(page),
        ),
        html: buildEmail({
          headline: `Hi ${student.full_name}, we got your registration`,
          body: `We received your Rag Day 27 registration.<br>${bodyHtml}${orderHtml(order)}${pageNote(page)}`,
          ctaLabel: "View my page",
          ctaUrl: page ?? siteUrl(),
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
            `Total due: ${fee}`,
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

/** The ID number behind a registration, for the link in the email. */
async function studentIdOf(registration?: string) {
  if (!registration) return null;
  const { data, error } = await createAdminClient()
    .from("registrations")
    .select("student_id")
    .eq("id", registration)
    .maybeSingle();
  if (error) console.error("Student ID lookup failed", error.message);
  return (data?.student_id as string | null | undefined) ?? null;
}

/**
 * Tells a student their payment was approved or rejected. Awaited, and returns
 * a sentence saying what happened, so the admin sees it.
 */
export async function paymentOutcome(
  student: {
    id?: string;
    full_name: string;
    email: string;
    payment_status: string;
    payment_note: string;
  },
  order?: OrderSummary | null,
): Promise<{ message: string; sent: boolean }> {
  const approved = student.payment_status === "paid";
  const page = studentLink(await studentIdOf(student.id));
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
      ...orderText(order),
      ...pageText(page),
    ),
    html: buildEmail({
      headline: approved
        ? `Congratulations ${student.full_name}, you're in`
        : `Hi ${student.full_name}, your registration was ${outcome}`,
      body: approved
        ? `Your Rag Day 27 registration has been <strong>approved</strong>. We look forward to seeing you there.${orderHtml(order)}${pageNote(page)}`
        : `Your Rag Day 27 registration was <strong>rejected</strong>.${student.payment_note ? `<br><span style="color:#515559">Reason: ${student.payment_note}</span>` : ""}${orderHtml(order)}${pageNote(page)}`,
      ctaLabel: "View my page",
      ctaUrl: page ?? siteUrl(),
      footerNote: "You are receiving this email because you registered for Rag Day 27.",
    }),
    category: `Registration ${outcome}`,
  });
  if (sent === "off") return { message: "", sent: false };
  return sent === "sent"
    ? { message: `Email sent to ${student.email}.`, sent: true }
    : { message: `Email failed to send. Use "Email again" to retry.`, sent: false };
}

/** Tells the manager the admin voided one of their expenses, and why. */
export function expenseVoided(expense: {
  manager_id: string;
  title: string;
  amount: number;
  void_reason: string;
}) {
  later("Expense voided", async () => {
    const manager = await staffMember(expense.manager_id);
    return sendMail({
      to: manager.to,
      subject: "Rag Day 27: expense voided",
      text: textBody(
        manager.name,
        `Your expense "${expense.title}" for ${taka(expense.amount)} was voided.`,
        `Reason: ${expense.void_reason}`,
        link("Expenses page", "/admin/expenses"),
      ),
      html: buildEmail({
        headline: `Hi ${manager.name}, an expense was voided`,
        body: `Your expense <strong>${expense.title}</strong> for <strong>${taka(expense.amount)}</strong> was <strong>voided</strong>. It no longer counts.<br><span style="color:#515559">Reason: ${expense.void_reason}</span>`,
        ctaLabel: "View Expenses page",
        ctaUrl: `${siteUrl()}/admin/expenses`,
        footerNote: "You are receiving this email because you are a Rag Day 27 team member.",
      }),
      category: "Expense voided",
    });
  });
}

/**
 * Tells a team member about money the admin recorded. A hand over or take back
 * waits for them to confirm it. A correction already counts.
 */
export function moneyRecorded(entry: {
  manager_id: string;
  amount: number;
  note: string;
  kind: "handover" | "correction";
}) {
  later("Money recorded", async () => {
    const manager = await staffMember(entry.manager_id);
    const amount = taka(Math.abs(entry.amount));
    const out = entry.amount < 0;
    const plain =
      entry.kind === "correction"
        ? `After counting your cash, the admin changed your balance by ${out ? "-" : "+"}${amount}.`
        : out
          ? `The admin recorded ${amount} handed back by you.`
          : `The admin recorded ${amount} given to you.`;
    const action =
      entry.kind === "correction"
        ? ""
        : out
          ? "Open the Money page and confirm once you have handed it back."
          : "Open the Money page and confirm once you have the money.";
    return sendMail({
      to: manager.to,
      subject:
        entry.kind === "correction"
          ? "Rag Day 27: balance corrected"
          : "Rag Day 27: please confirm money",
      text: textBody(
        manager.name,
        plain,
        `Note: ${entry.note}`,
        action,
        link("Money page", "/admin/money"),
      ),
      html: buildEmail({
        headline:
          entry.kind === "correction"
            ? `Hi ${manager.name}, your balance was corrected`
            : `Hi ${manager.name}, please confirm this money`,
        body: `${plain}<br><span style="color:#515559">Note: ${entry.note}</span>${action ? `<br>${action}` : ""}`,
        ctaLabel: "Open Money page",
        ctaUrl: `${siteUrl()}/admin/money`,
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
