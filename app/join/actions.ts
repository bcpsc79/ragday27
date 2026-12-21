"use server";

import {
  type NewRegistration,
  type OrderSummary,
  registrationReceived,
} from "@/lib/notify";
import { registrationClosed } from "@/components/join/content";
import { createClient } from "@/lib/supabase/server";

export type JoinResult =
  | "saved"
  | "duplicate"
  | "idNumber"
  | "transaction"
  | "closed"
  | "failed"
  // The prices moved since the student looked. Nothing was saved. `changed` is
  // the total the server works out now.
  | { changed: number };

export type JoinInput = {
  full_name: string;
  section: string;
  roll: string;
  student_id: string;
  gender: string;
  phone: string;
  email: string;
  white_shirt_size: string;
  items: { product: string; style: string; size: string; qty: number }[];
  // The total the student was shown. The server checks it, never trusts it.
  expected: number;
  bkash_number: string;
  payment_ref: string;
};

/**
 * Saves a registration and its order, then sends the emails. Anyone can call
 * this, so it works with the public key: the place_order function in the
 * database validates everything and works out the total itself.
 */
export async function register(input: JoinInput): Promise<JoinResult> {
  if (registrationClosed) return "closed";

  // One line each, so typed text can't add lines of its own to an email.
  const line = (value: unknown) =>
    String(value ?? "")
      .replace(/\s+/g, " ")
      .trim();
  const orNull = (value: unknown) => line(value) || null;

  const items = Array.isArray(input.items) ? input.items : [];

  // bKash is the only way to pay.
  const student = {
    full_name: line(input.full_name),
    section: line(input.section),
    roll: line(input.roll),
    student_id: line(input.student_id),
    phone: line(input.phone),
    email: line(input.email),
    payment_method: "bkash",
    bkash_number: line(input.bkash_number),
    payment_ref: orNull(input.payment_ref),
  } satisfies NewRegistration;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("place_order", {
    p_full_name: student.full_name,
    p_section: student.section,
    p_roll: student.roll,
    p_student_id: student.student_id,
    p_gender: line(input.gender),
    p_phone: student.phone,
    p_email: student.email,
    p_white_shirt_size: orNull(input.white_shirt_size),
    p_payment_method: student.payment_method,
    p_bkash_number: student.bkash_number,
    p_payment_ref: student.payment_ref,
    p_pay_to: null,
    p_items: items.map((item) => ({
      product: line(item?.product),
      style: orNull(item?.style),
      size: orNull(item?.size),
      qty: Number(item?.qty),
    })),
    p_expected: Number.isInteger(input.expected) ? input.expected : -1,
  });

  if (!error) {
    registrationReceived(student, data as OrderSummary);
    return "saved";
  }

  const changed = /order_total_changed:(\d+)/.exec(error.message);
  if (changed) return { changed: Number(changed[1]) };
  if (error.message.includes("registration_closed")) return "closed";
  if (error.message.includes("registrations_id_number")) return "idNumber";
  if (error.message.includes("registrations_student")) return "duplicate";
  if (error.message.includes("registrations_payment_ref")) {
    return "transaction";
  }
  console.error("Registration failed", error.message);
  return "failed";
}
