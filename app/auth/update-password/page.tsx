import type { Metadata } from "next";
import { AuthShell } from "@/components/admin/auth-shell";
import { UpdatePasswordForm } from "@/components/update-password-form";

export const metadata: Metadata = { title: "New password - Rag Day 27" };

export default function Page() {
  return (
    <AuthShell title="New password">
      <UpdatePasswordForm />
    </AuthShell>
  );
}
