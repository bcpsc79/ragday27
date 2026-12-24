"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { OwnPhoto } from "@/lib/gallery-shared";
import { MyPhotos } from "./my-photos";
import { Upload } from "./upload";

/** The gallery panel on a student's own page: the only place to add photos. */
export function StudentUpload({ reviewed, photos }: { reviewed: boolean; photos: OwnPhoto[] }) {
  const router = useRouter();
  return (
    <section className="rd-join-panel rd-join-panel--yellow rd-student-upload">
      <h2 className="rd-join-panel__title">Your photos</h2>
      <p>Add your photos to the batch gallery.</p>
      <Upload reviewed={reviewed} onDone={() => router.refresh()} />
      <MyPhotos photos={photos} />
      <p>
        <Link href="/gallery">See the gallery</Link>
      </p>
    </section>
  );
}
