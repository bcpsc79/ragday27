"use server";

import { type NewRegistration, registrationReceived } from "@/lib/notify";
import { createClient } from "@/lib/supabase/server";

export type JoinResult = "saved" | "duplicate" | "transaction" | "failed";

/**
 * Saves a registration, then sends the emails. Anyone can call this, so it
 * writes with the public key: the database rules decide what is accepted.
 */
export async function register(
  input: Record<string, string>,
  cash: boolean,
): Promise<JoinResult> {
  // One line each, so typed text can't add lines of its own to an email.
  const text = (key: string) =>
    String(input[key] ?? "")
      .replace(/\s+/g, " ")
      .trim();

  const student: NewRegistration = {
    full_name: text("full_name"),
    section: text("section"),
    roll: text("roll"),
    phone: text("phone"),
    email: text("email"),
    shirt_size: text("shirt_size"),
    ...(cash
      ? { payment_method: "cash", pay_to: text("pay_to") }
      : {
          payment_method: "bkash",
          bkash_number: text("bkash_number"),
          payment_ref: text("payment_ref") || null,
        }),
  };

  const supabase = await createClient();
  const { error } = await supabase
    .from("registrations")
    .insert({ ...student, nickname: text("nickname") || null });

  if (!error) {
    registrationReceived(student);
    return "saved";
  }
  if (error.message.includes("registrations_student")) return "duplicate";
  if (error.message.includes("registrations_payment_ref")) {
    return "transaction";
  }
  console.error("Registration failed", error.message);
  return "failed";
}
