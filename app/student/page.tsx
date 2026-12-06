import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Footer } from "@/components/home/footer";
import { Header } from "@/components/home/header";
import { Spinner } from "@/components/spinner";
import { StudentPortal } from "@/components/student/portal";
import { loadPortal, currentStudentId } from "@/lib/student";
import "@/components/home/home.css";
import "@/components/acorn/acorn.css";
import "@/components/admin/admin.css";
import "@/components/join/join.css";
import "@/components/student/student.css";

export const metadata: Metadata = {
  title: "My page - Rag Day 27",
  robots: { index: false },
};

async function Portal() {
  const studentId = await currentStudentId();
  if (!studentId) redirect("/student/login");
  const portal = await loadPortal(studentId);
  if (!portal) redirect("/student/login");
  return <StudentPortal portal={portal} />;
}

export default function Page() {
  return (
    <div className="rd-page rd-redesign rd-default">
      <Header alwaysShowLogo />
      <div className="rd-main-content-wrapper">
        <main className="rd-grid-container">
          <Suspense fallback={<Spinner />}>
            <Portal />
          </Suspense>
        </main>
        <Footer />
      </div>
    </div>
  );
}
