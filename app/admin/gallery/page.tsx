/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ActionForm } from "@/components/admin/action-form";
import { unwrap } from "@/components/admin/parts";
import { requireAdmin } from "@/lib/auth";
import { galleryReady } from "@/lib/gallery";
import { createAdminClient } from "@/lib/supabase/admin";
import "@/components/gallery/gallery.css";
import { reviewPhoto } from "./actions";

type Waiting = {
  id: string;
  url: string;
  thumb_url: string;
  owner_name: string;
  caption: string;
  status: "pending" | "hidden";
};

export default async function Review() {
  await requireAdmin();
  if (!(await galleryReady())) {
    return (
      <>
        <h1>Gallery review</h1>
        <p>The gallery isn’t set up on the server yet.</p>
      </>
    );
  }
  const photos = unwrap<Waiting[]>(
    await createAdminClient()
      .from("gallery_photos")
      .select("id, url, thumb_url, owner_name, caption, status")
      .in("status", ["pending", "hidden"])
      .order("created_at")
      .limit(60),
  );

  return (
    <>
      <h1>Gallery review</h1>
      <p>
        New photos and reported photos wait here. Once approved, anyone can see them in the{" "}
        <Link href="/gallery">gallery</Link>.
      </p>
      {photos.length === 0 && <p>Nothing is waiting.</p>}
      <div className="rd-gallery__review">
        {photos.map((photo) => (
          <ActionForm action={reviewPhoto} key={photo.id} className="rd-gallery__card">
            <a href={photo.url} target="_blank" rel="noreferrer">
              <img src={photo.thumb_url} alt={`Photo from ${photo.owner_name}`} />
            </a>
            <p>
              {photo.owner_name}
              {photo.status === "hidden" && " (reported)"}
            </p>
            {photo.caption && <p>{photo.caption}</p>}
            <input type="hidden" name="id" value={photo.id} />
            <div className="rd-gallery__row">
              <button className="rd-admin-button rd-admin-button--solid" name="decision" value="approve">
                Approve
              </button>
              <button className="rd-admin-button" name="decision" value="delete" data-confirm="Delete this photo for good?">
                Delete
              </button>
            </div>
          </ActionForm>
        ))}
      </div>
    </>
  );
}
