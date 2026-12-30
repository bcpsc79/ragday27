import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { StudentUpload } from "@/components/gallery/student-upload";
import { Footer } from "@/components/home/footer";
import { Header } from "@/components/home/header";
import { Spinner } from "@/components/spinner";
import { StudentPortal } from "@/components/student/portal";
import { galleryReady, ownPhotos, studentUploader } from "@/lib/gallery";
import { loadPortal, currentStudentId } from "@/lib/student";
import "@/components/home/home.css";
import "@/components/acorn/acorn.css";
import "@/components/admin/admin.css";
import "@/components/join/join.css";
import "@/components/student/student.css";
import "@/components/gallery/gallery.css";

export const metadata: Metadata = {
  title: "My page - Rag Day 27",
  robots: { index: false },
};

async function Portal() {
  const studentId = await currentStudentId();
  if (!studentId) redirect("/student/login");
  const portal = await loadPortal(studentId);
  if (!portal) redirect("/student/login");
  const [uploader, ready] = await Promise.all([studentUploader(), galleryReady()]);
  return (
    <StudentPortal portal={portal}>
      {ready && (
        <p className="rd-student__gallery">
          <Link
            className="moz-button rd-btn-primary"
            href={uploader?.girl ? "/gallery/fotofilm/girls" : "/gallery"}
          >
            {uploader?.girl ? "Girls-only photos" : "View gallery"}
          </Link>
        </p>
      )}
      {uploader && ready && (
        <StudentUpload reviewed={uploader.reviewed} photos={await ownPhotos(uploader.person)} />
      )}
    </StudentPortal>
  );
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
