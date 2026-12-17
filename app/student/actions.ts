"use server";

import { redirect } from "next/navigation";
import { attempt, currentStudentId, endSession, loadPortal, startSession } from "@/lib/student";
import { createAdminClient } from "@/lib/supabase/admin";

export type LoginState = { error: string } | null;

export async function login(
  _previous: LoginState,
  data: FormData,
): Promise<LoginState> {
  const roll = String(data.get("roll") ?? "").trim();
  const studentId = String(data.get("student_id") ?? "").replace(/\D/g, "");
  if (!/^\d{1,6}$/.test(roll) || !/^\d{6}$/.test(studentId)) {
    return { error: "Enter your roll number and your 6 digit ID number." };
  }

  const result = await attempt(roll, studentId);
  if (!result.ok) {
    return {
      error:
        result.reason === "slow"
          ? "Too many tries. Wait a few minutes and try again."
          : result.reason === "failed"
            ? "Something went wrong on our side. Try again in a moment."
            : "Those details don't match a registration.",
    };
  }
  await startSession(result.studentId);
  redirect("/student");
}

export async function logout() {
  await endSession();
  redirect("/student/login");
}

export type EditResult = { ok: boolean; message: string };

/** Student changes sizes on their own order items. Only allowed before payment is approved. */
export async function updateMyOrderSizes(
  _previous: EditResult | null,
  data: FormData,
): Promise<EditResult> {
  const studentId = await currentStudentId();
  if (!studentId) return { ok: false, message: "Not signed in." };

  const portal = await loadPortal(studentId);
  if (!portal) return { ok: false, message: "Registration not found." };
  if (portal.status === "paid") return { ok: false, message: "Payment already approved — ask the team to change your size." };

  let items: { itemId: string; size: string }[];
  try {
    items = JSON.parse(String(data.get("items") ?? "[]"));
  } catch {
    return { ok: false, message: "Bad data." };
  }

  const db = createAdminClient();
  for (const { itemId, size } of items) {
    const { error } = await db
      .from("order_items")
      .update({ size: size || null })
      .eq("id", itemId)
      .eq("registration_id", portal.registrationId);
    if (error) return { ok: false, message: error.message };
  }

  const whiteShirtSize = String(data.get("white_shirt_size") ?? "").trim();
  if (whiteShirtSize && portal.lines.some((l) => l.item === "white-shirt")) {
    const { error } = await db
      .from("registrations")
      .update({ white_shirt_size: whiteShirtSize })
      .eq("id", portal.registrationId);
    if (error) return { ok: false, message: error.message };
  }

  return { ok: true, message: "Sizes updated." };
}
