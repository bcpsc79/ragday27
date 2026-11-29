import type { Metadata } from "next";
import { AuthShell } from "@/components/admin/auth-shell";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Team sign in - Rag Day 27" };

export default function Page() {
  return (
    <AuthShell title="Team sign in">
      <p>For organisers only. Students register on the Join In page.</p>
      <LoginForm />
    </AuthShell>
  );
}
