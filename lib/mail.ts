import "server-only";
import { MailtrapClient } from "mailtrap";

/**
 * Plain text email telling a student the outcome. Returns a sentence saying
 * what happened, so a mail problem never undoes the admin's decision.
 */
export async function sendOutcome(student: {
  full_name: string;
  email: string;
  payment_status: string;
  payment_note: string;
}) {
  const { MAILTRAP_API_KEY, MAIL_FROM } = process.env;
  if (!MAILTRAP_API_KEY || !MAIL_FROM) {
    return "";
  }

  const approved = student.payment_status === "paid";
  const outcome = approved ? "approved" : "rejected";
  const lines = [
    `Hi ${student.full_name},`,
    "",
    `Your Rag Day 27 registration is ${outcome}.`,
  ];
  if (!approved && student.payment_note) {
    lines.push(`Reason: ${student.payment_note}`);
  }

  try {
    await new MailtrapClient({ token: MAILTRAP_API_KEY }).send({
      from: { email: MAIL_FROM, name: "Rag Day 27" },
      to: [{ email: student.email }],
      subject: `Rag Day 27: registration ${outcome}`,
      text: lines.join("\n"),
      category: `Registration ${outcome}`,
    });
  } catch (error) {
    // Only the message: the full error carries the request, token included.
    console.error(
      "Email failed",
      error instanceof Error ? error.message : error,
    );
    return "Email failed to send. Use “Email again” to retry.";
  }
  return `Email sent to ${student.email}.`;
}
