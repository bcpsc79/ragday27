import { revalidatePath } from "next/cache";
import { addUpload } from "@/lib/gallery";
import { pickedFile } from "@/lib/storage";

// A plain endpoint, not a server action, so the browser can report how much of
// each photo has been sent.
export async function POST(request: Request) {
  // Only our own pages may post here. Server actions check this for us; a route
  // handler has to do it itself.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) {
    return Response.json({ message: "Not allowed." }, { status: 403 });
  }
  const data = await request.formData().catch(() => null);
  const file = data && pickedFile(data, "photo");
  if (!file) return Response.json({ message: "Pick a photo." }, { status: 400 });

  const result = await addUpload(file);
  if (!result.ok) return Response.json({ message: result.message }, { status: 400 });
  revalidatePath("/gallery");
  return Response.json({ waiting: result.waiting });
}
