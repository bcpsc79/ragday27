import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "./supabase/server";

export type Role = "admin" | "senior_manager" | "manager";

export type Staff = {
  id: string;
  full_name: string;
  role: Role;
  avatar_url: string | null;
};

/** Signed in user and their staff profile. Profile is null for non staff. */
export const getSession = cache(async () => {
  const supabase = await createClient();
  let claims;
  try {
    const result = await supabase.auth.getClaims();
    claims = result.data;
  } catch {
    redirect("/auth/login");
  }
  const userId = claims?.claims.sub;
  if (!userId) redirect("/auth/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, full_name, role, avatar_url")
    .eq("id", userId)
    .eq("active", true)
    .maybeSingle();
  if (error) throw new Error(error.message);

  return { supabase, staff: profile as Staff | null };
});

export async function requireStaff() {
  const { supabase, staff } = await getSession();
  if (!staff) redirect("/admin");
  return { supabase, staff };
}

export async function requireAdmin() {
  const session = await requireStaff();
  if (session.staff.role !== "admin") redirect("/admin");
  return session;
}

export async function requireSeniorOrAdmin() {
  const session = await requireStaff();
  if (session.staff.role !== "admin" && session.staff.role !== "senior_manager")
    redirect("/admin");
  return session;
}
