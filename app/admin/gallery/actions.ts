"use server";

import { revalidatePath } from "next/cache";
import { removePhoto } from "@/app/gallery/actions";
import type { Result } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function reviewPhoto(data: FormData): Promise<Result> {
  await requireAdmin();
  const id = String(data.get("id") ?? "");
  if (data.get("decision") === "delete") {
    const answer = await removePhoto(id);
    if (answer.ok) revalidatePath("/admin/gallery");
    return answer;
  }
  const { data: rows, error } = await createAdminClient()
    .from("gallery_photos")
    .update({ status: "live" })
    .eq("id", id)
    .select("id");
  if (error) return { ok: false, message: "Could not approve it. Try again." };
  if (!rows?.length) return { ok: false, message: "That photo is no longer here." };
  revalidatePath("/admin/gallery");
  return { ok: true, message: "Approved." };
}
