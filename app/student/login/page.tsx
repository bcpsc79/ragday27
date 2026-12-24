import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthShell } from "@/components/admin/auth-shell";
import { StudentLoginForm } from "@/components/student/login-form";
import { currentStudentId, loadPortal } from "@/lib/student";
import "@/components/join/join.css";

export const metadata: Metadata = {
  title: "Student login - Rag Day 27",
  robots: { index: false },
};

async function Form({ searchParams }: { searchParams: Promise<{ expired?: string; next?: string }> }) {
  const { expired, next } = await searchParams;
  // Already logged in: go straight on. The registration is checked too, or a
  // removed one would bounce between this page and /student for ever.
  const id = await currentStudentId();
  if (id && (await loadPortal(id))) redirect(next === "gallery" ? "/gallery" : "/student");
  return <StudentLoginForm expired={expired === "1"} next={next} />;
}

export default function Page(props: {
  searchParams: Promise<{ expired?: string; next?: string }>;
}) {
  return (
    <AuthShell title="Student login">
      <p>
        See your registration, payment and what you collect on the day. Enter
        the roll number and ID number you registered with.
      </p>
      <Suspense>
        <Form searchParams={props.searchParams} />
      </Suspense>
    </AuthShell>
  );
}
