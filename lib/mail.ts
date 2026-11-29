import "server-only";
import { MailtrapClient } from "mailtrap";

export type Mail = {
  to: string[];
  subject: string;
  text: string;
  html?: string;
  category: string;
};

/**
 * Sends one email through Mailtrap. Never throws, so a mail problem never
 * undoes what was just saved. "off" means email is not set up, or nobody to
 * send to.
 */
export async function sendMail({
  to,
  ...mail
}: Mail): Promise<"sent" | "off" | "failed"> {
  const { MAILTRAP_API_KEY, MAIL_FROM } = process.env;
  if (!MAILTRAP_API_KEY || !MAIL_FROM || !to.length) return "off";

  try {
    await new MailtrapClient({ token: MAILTRAP_API_KEY }).send({
      ...mail,
      from: { email: MAIL_FROM, name: "Rag Day 27" },
      to: to.map((email) => ({ email })),
    });
  } catch (error) {
    // Only the message: the full error carries the request, token included.
    console.error(
      `Email "${mail.category}" failed`,
      error instanceof Error ? error.message : error,
    );
    return "failed";
  }
  return "sent";
}
