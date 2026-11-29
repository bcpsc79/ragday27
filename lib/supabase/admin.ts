import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Client with the secret key. It ignores row level security, so call
 * requireAdmin() before using it. Needed only to manage staff accounts.
 */
export function createAdminClient() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("SUPABASE_SECRET_KEY is not set.");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
