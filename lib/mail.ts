import "server-only";
import nodemailer from "nodemailer";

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
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return "No email sent: email isn’t set up yet.";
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

  const port = Number(SMTP_PORT || 465);
  try {
    await nodemailer
      .createTransport({
        host: SMTP_HOST,
        port,
        secure: port === 465,
        auth: { user: SMTP_USER, pass: SMTP_PASS },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      })
      .sendMail({
        from: MAIL_FROM || SMTP_USER,
        to: student.email,
        subject: `Rag Day 27: registration ${outcome}`,
        text: lines.join("\n"),
      });
  } catch (error) {
    console.error("Email failed", error);
    return "Email failed to send. Use “Email again” to retry.";
  }
  return `Email sent to ${student.email}.`;
}
