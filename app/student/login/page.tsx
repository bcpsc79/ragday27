import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/admin/auth-shell";
import { StudentLoginForm } from "@/components/student/login-form";
import "@/components/join/join.css";

export const metadata: Metadata = {
  title: "Student login - Rag Day 27",
  robots: { index: false },
};

async function Form({ searchParams }: { searchParams: Promise<{ expired?: string; next?: string }> }) {
  const { expired, next } = await searchParams;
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
