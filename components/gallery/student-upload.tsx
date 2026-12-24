"use client";

import Link from "next/link";
import type { OwnPhoto } from "@/lib/gallery-shared";
import { MyPhotos } from "./my-photos";
import { Uploader } from "./uploader";

/** The gallery part of a student's own page: the only place to add photos. */
export function StudentUpload({ reviewed, photos }: { reviewed: boolean; photos: OwnPhoto[] }) {
  return (
    <>
      <section className="rd-join-panel rd-join-panel--yellow rd-upload">
        <h2 className="rd-join-panel__title">Add your photos</h2>
        <Uploader reviewed={reviewed} />
      </section>
      <section className="rd-photos">
        <div className="rd-photos__head">
          <h2>Your photos ({photos.length})</h2>
          <Link href="/gallery">See the gallery</Link>
        </div>
        <MyPhotos photos={photos} />
      </section>
    </>
  );
}
