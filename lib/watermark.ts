import { buffer } from "node:stream/consumers";
import type { Readable } from "node:stream";
import type { Viewer } from "@/lib/gallery";
import { createAdminClient } from "@/lib/supabase/admin";

// The service in deploy/watermark, on the same machine.
const SERVICE = process.env.WATERMARK_URL ?? "http://127.0.0.1:3140";

/**
 * This viewer's own copy of a girls-only photo, carrying their code, with a note
 * that they opened it. Throws rather than hand out an unmarked photo.
 */
export async function markFor(who: Viewer, kind: "gallery" | "thumbs", photo: string, file: Readable) {
  const db = createAdminClient();
  const { person } = who;
  const viewer = await db
    .from("gallery_viewers")
    .upsert(
      { person, name: who.student?.name ?? "Team member" },
      { onConflict: "person", ignoreDuplicates: true },
    );
  if (viewer.error) throw new Error(viewer.error.message);
  const [code, view] = await Promise.all([
    db.from("gallery_viewers").select("code").eq("person", person).single(),
    db
      .from("gallery_views")
      .upsert({ person, photo, kind }, { onConflict: "person,photo,kind", ignoreDuplicates: true }),
  ]);
  if (code.error || view.error) throw new Error((code.error ?? view.error)!.message);

  const marked = await fetch(`${SERVICE}/mark?code=${code.data.code}`, {
    method: "POST",
    body: new Uint8Array(await buffer(file)),
    signal: AbortSignal.timeout(60_000),
    cache: "no-store",
  });
  if (!marked.ok) throw new Error(`watermark service: ${marked.status}`);
  return marked.arrayBuffer();
}
