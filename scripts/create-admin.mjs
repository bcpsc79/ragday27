// Makes the first admin account and prints a generated password.
// Usage: node --env-file=.env.local scripts/create-admin.mjs you@example.com "Your Name"
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const [email, name] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;

if (!email || !name) {
  console.error(
    'Usage: node --env-file=.env.local scripts/create-admin.mjs you@example.com "Your Name"',
  );
  process.exit(1);
}
if (!url || !secret) {
  console.error("Supabase URL or secret key is missing from .env.local.");
  process.exit(1);
}

const supabase = createClient(url, secret, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const password = randomBytes(12).toString("base64url");

const created = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
});
if (created.error) {
  console.error(created.error.message);
  process.exit(1);
}

const { error } = await supabase
  .from("profiles")
  .insert({ id: created.data.user.id, full_name: name, role: "admin" });
if (error) {
  await supabase.auth.admin.deleteUser(created.data.user.id);
  console.error(`${error.message}\nHas the database SQL been run?`);
  process.exit(1);
}

console.log(`Admin account made.
Email:    ${email}
Password: ${password}
Sign in at /auth/login and change the password.`);
