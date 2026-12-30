import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { createAdminClient } from "./supabase/admin";

// Student access. Students have no account: they are let in either by the link
// in their email or by roll number plus ID number. Both end in the same signed
// cookie, which names a row in student_sessions. Only the newest few rows of an
// ID number stand, so logging in on another device signs the oldest one out.

export const COOKIE = "rd_student";
export const LINK_DAYS = 30;
const SESSION_DAYS = 7;
const DAY = 24 * 60 * 60;
const MAX_DEVICES = 2;
/** Logins of one ID number in a day after which its phone number is asked for. */
const FREE_LOGINS = 2;

type Kind = "link" | "session";

const key = () => {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("SUPABASE_SECRET_KEY is not set.");
  // A key of its own, so these tokens are useless anywhere else.
  return createHmac("sha256", secret).update("ragday27-student-v1").digest();
};

const sign = (text: string) =>
  createHmac("sha256", key()).update(text).digest("base64url");

const now = () => Math.floor(Date.now() / 1000);

/** A signed token. A session also carries its row in student_sessions. */
function make(kind: Kind, studentId: string, seconds: number, session?: string) {
  const body = [kind, studentId, now() + seconds, ...(session ? [session] : [])].join(".");
  return `${body}.${sign(body)}`;
}

/** What a valid, unexpired token of this kind says, otherwise null. */
function read(token: string | undefined, kind: Kind) {
  const parts = token?.split(".");
  if (!parts || parts.length !== (kind === "session" ? 5 : 4)) return null;
  const signature = parts.pop()!;
  const [k, studentId, expires, session] = parts;
  if (k !== kind || !/^\d{6}$/.test(studentId) || !/^\d+$/.test(expires)) {
    return null;
  }
  const expected = Buffer.from(sign(parts.join(".")));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return null;
  }
  return Number(expires) > now() ? { studentId, session } : null;
}

/** The address in a student's email. Good for 30 days. */
export function studentLink(studentId: string | null | undefined) {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (!site || !studentId) return null;
  const token = make("link", studentId, LINK_DAYS * DAY);
  return `${site}/student/enter?t=${encodeURIComponent(token)}`;
}

export const linkOwner = (token: string | undefined) => read(token, "link")?.studentId ?? null;

/** The signed session in this browser's cookie, whether or not it still stands. */
const cookieSession = async () => read((await cookies()).get(COOKIE)?.value, "session");

/** Lets this student in on this browser. */
export async function startSession(studentId: string) {
  await dropSession();
  const table = () => createAdminClient().from("student_sessions");
  const device = (await headers()).get("user-agent")?.slice(0, 200) ?? "";
  const added = await table().insert({ student_id: studentId, device }).select("id").single();
  if (added.error) throw new Error(added.error.message);

  const older = await table()
    .select("id")
    .eq("student_id", studentId)
    .is("ended_at", null)
    .order("created_at", { ascending: false })
    .range(MAX_DEVICES, MAX_DEVICES + 100);
  if (older.error) throw new Error(older.error.message);
  if (older.data.length) {
    const { error } = await table().update(ended()).in("id", older.data.map((row) => row.id));
    if (error) throw new Error(error.message);
  }

  (await cookies()).set(COOKIE, make("session", studentId, SESSION_DAYS * DAY, added.data.id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * DAY,
  });
}

const ended = () => ({ ended_at: new Date().toISOString() });

/** Frees this browser's place. */
async function dropSession() {
  const current = await cookieSession();
  if (!current) return;
  const { error } = await createAdminClient().from("student_sessions").update(ended()).eq("id", current.session);
  if (error) throw new Error(error.message);
}

export async function endSession() {
  await dropSession();
  (await cookies()).delete(COOKIE);
}

/** ID number of the signed in student, or null. */
export async function currentStudentId() {
  const current = await cookieSession();
  if (!current) return null;
  const { data, error } = await createAdminClient()
    .from("student_sessions")
    .select("id")
    .eq("id", current.session)
    .eq("student_id", current.studentId)
    .is("ended_at", null)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? current.studentId : null;
}

/** Same roll with or without leading zeros. */
export const sameRoll = (a: string, b: string) =>
  a.replace(/^0+/, "") === b.replace(/^0+/, "");

// Guessing -----------------------------------------------------------------------

// Roll and ID numbers are short, so wrong guesses are limited, per address and
// per ID number. Kept in memory: a restart only clears the counters.
const WINDOW = 15 * 60 * 1000;
const MAX_MISSES = 8;
const misses = new Map<string, number[]>();

const recent = (id: string) => {
  const list = (misses.get(id) ?? []).filter((t) => Date.now() - t < WINDOW);
  if (list.length) misses.set(id, list);
  else misses.delete(id);
  return list;
};

async function address() {
  const h = await headers();
  return (
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

export type Attempt =
  | { ok: true; studentId: string }
  | { ok: false; reason: "wrong" | "slow" | "failed" | "phone" | "wrong-phone" };

/** The last ten digits, so 017…, 88017… and +88017… all match. */
const phoneDigits = (phone: string) => phone.replace(/\D/g, "").slice(-10);

/** Whether this ID number has been logging in often. */
async function looksOdd(studentId: string) {
  const since = new Date(Date.now() - DAY * 1000).toISOString();
  const { data, error } = await createAdminClient()
    .from("student_sessions")
    .select("id")
    .eq("student_id", studentId)
    .gte("created_at", since)
    .limit(FREE_LOGINS);
  if (error) throw new Error(error.message);
  return data.length >= FREE_LOGINS;
}

/**
 * Checks a roll and ID number pair against the registrations. When something
 * looks odd, the registration's phone number has to match too.
 */
export async function attempt(roll: string, studentId: string, phone = ""): Promise<Attempt> {
  const ids = [`ip:${await address()}`, `id:${studentId}`];
  if (ids.some((id) => recent(id).length >= MAX_MISSES)) {
    return { ok: false, reason: "slow" };
  }

  const { data, error } = await createAdminClient()
    .from("registrations")
    .select("roll, phone")
    .eq("student_id", studentId)
    .maybeSingle();
  if (error) {
    console.error("Student login lookup failed", error.message);
    return { ok: false, reason: "failed" };
  }

  const miss = () => {
    for (const id of ids) misses.set(id, [...recent(id), Date.now()]);
  };
  if (!data || !sameRoll(String(data.roll), roll)) {
    miss();
    return { ok: false, reason: "wrong" };
  }
  const known = phoneDigits(String(data.phone ?? ""));
  // A registration with no usable phone number cannot be asked for one.
  if (known.length === 10 && (await looksOdd(studentId))) {
    if (!phone) return { ok: false, reason: "phone" };
    if (phoneDigits(phone) !== known) {
      miss();
      return { ok: false, reason: "wrong-phone" };
    }
  }
  return { ok: true, studentId };
}

// The portal -------------------------------------------------------------------------

export type Portal = {
  name: string;
  section: string;
  roll: string;
  studentId: string;
  registrationId: string;
  status: "unpaid" | "submitted" | "paid" | "rejected";
  note: string;
  method: "bkash" | "cash";
  payTo: string | null;
  total: number | null;
  paid: number | null;
  paidAt: string | null;
  registeredAt: string;
  lines: { item: string; itemId: string | null; name: string; qty: number; size: string | null; style: string | null; given: boolean; sized: boolean }[];
};

/** What one student may see. Never a phone number, email or payment number. */
export async function loadPortal(studentId: string): Promise<Portal | null> {
  const db = createAdminClient();
  const { data: r, error } = await db
    .from("registrations")
    .select(
      "id, full_name, section, roll, student_id, payment_status, payment_note, payment_method, pay_to, total_due, paid_amount, paid_at, created_at, white_shirt_size",
    )
    .eq("student_id", studentId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!r) return null;

  const [items, given, payee] = await Promise.all([
    db
      .from("order_items")
      .select("id, product_id, style, size, qty, product:products(name, sort, sized)")
      .eq("registration_id", r.id),
    db.from("supplies").select("item").eq("registration_id", r.id),
    r.pay_to
      ? db.from("profiles").select("full_name").eq("id", r.pay_to).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  for (const part of [items, given, payee]) {
    if (part.error) throw new Error(part.error.message);
  }
  const handed = new Set((given.data ?? []).map((g) => g.item as string));

  type Item = {
    id: string;
    product_id: string;
    style: string | null;
    size: string | null;
    qty: number;
    product: { name: string; sort: number; sized: boolean } | { name: string; sort: number; sized: boolean }[] | null;
  };
  const ordered = ((items.data ?? []) as unknown as Item[])
    .map((i) => {
      const product = Array.isArray(i.product) ? i.product[0] : i.product;
      return { i, name: product?.name ?? i.product_id, sort: product?.sort ?? 99, sized: product?.sized ?? false };
    })
    .sort((a, b) => a.sort - b.sort);

  const lines: Portal["lines"] = [];
  if (r.white_shirt_size) {
    lines.push({
      item: "white-shirt",
      itemId: null,
      name: "White shirt",
      qty: 1,
      size: r.white_shirt_size,
      style: null,
      given: handed.has("white-shirt"),
      sized: true,
    });
  }
  for (const { i, name, sized } of ordered) {
    lines.push({
      item: i.product_id,
      itemId: i.id,
      name,
      qty: i.qty,
      size: i.size,
      style: i.style,
      given: handed.has(i.product_id),
      sized,
    });
  }

  return {
    name: r.full_name,
    section: r.section,
    roll: r.roll,
    studentId: r.student_id as string,
    registrationId: r.id,
    status: r.payment_status,
    note: r.payment_note,
    method: r.payment_method,
    payTo: (payee.data?.full_name as string | undefined) ?? null,
    total: r.total_due,
    paid: r.paid_amount,
    paidAt: r.paid_at,
    registeredAt: r.created_at,
    lines,
  };
}
