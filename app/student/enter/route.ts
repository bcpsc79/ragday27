import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";
import { linkOwner, startSession } from "@/lib/student";

// The address in the student's email. A good link signs them in and opens the
// portal. A bad or old one sends them to the login page.
export async function GET(request: NextRequest) {
  const studentId = linkOwner(request.nextUrl.searchParams.get("t") ?? undefined);
  if (!studentId) redirect("/student/login?expired=1");
  await startSession(studentId);
  redirect("/student");
}
