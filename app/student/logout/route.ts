import { endSession } from "@/lib/student";

// A real page load rather than a server action, so the browser applies the
// header that throws away its saved copies.
export async function POST() {
  await endSession();
  return new Response(null, {
    status: 303,
    headers: { Location: "/student/login", "Clear-Site-Data": '"cache"' },
  });
}
