"use server";

import { redirect } from "next/navigation";
import { attempt, endSession, startSession } from "@/lib/student";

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
  redirect(data.get("next") === "gallery" ? "/gallery" : "/student");
}

export async function logout() {
  await endSession();
  redirect("/student/login");
}
