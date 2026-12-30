import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = { id: string; student_id: string; created_at: number; ended_at: string | null };
let rows: Row[] = [];
let jar = new Map<string, string>();
let made = 0;

// Just enough of the query builder for the sessions table.
function query() {
  const tests: ((r: Row) => boolean)[] = [];
  let action = "select";
  let from = 0;
  let to = Infinity;
  let row: Row;
  let change: Partial<Row>;
  const run = () => {
    if (action === "insert") return { data: row, error: null };
    const hit = rows.filter((r) => tests.every((t) => t(r))).sort((a, b) => b.created_at - a.created_at);
    if (action === "update") hit.forEach((r) => Object.assign(r, change));
    return { data: hit.slice(from, to), error: null };
  };
  const q = {
    insert(v: { student_id: string }) {
      action = "insert";
      row = { id: `s${++made}`, student_id: v.student_id, created_at: made, ended_at: null };
      rows.push(row);
      return q;
    },
    update: (v: Partial<Row>) => ((action = "update"), (change = v), q),
    is: (k: keyof Row, v: null) => (tests.push((r) => r[k] === v), q),
    select: () => q,
    order: () => q,
    range: (a: number) => ((from = a), q),
    gte: () => q,
    limit: (n: number) => ((to = n), q),
    eq: (k: keyof Row, v: string) => (tests.push((r) => r[k] === v), q),
    in: (k: keyof Row, v: string[]) => (tests.push((r) => v.includes(r[k] as string)), q),
    single: async () => run(),
    maybeSingle: async () => ({ data: (run().data as Row[])[0] ?? null, error: null }),
    then: (done: (v: ReturnType<typeof run>) => void) => done(run()),
  };
  return q;
}

vi.mock("server-only", () => ({}));
const registration = { roll: "12", phone: "01712-345678" };
const registrations = {
  select: () => registrations,
  eq: () => registrations,
  maybeSingle: async () => ({ data: registration, error: null }),
};
vi.mock("./supabase/admin", () => ({
  createAdminClient: () => ({ from: (table: string) => (table === "registrations" ? registrations : query()) }),
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { value: jar.get(k)! } : undefined),
    set: (k: string, v: string) => jar.set(k, v),
    delete: (k: string) => jar.delete(k),
  }),
}));

const { attempt, currentStudentId, endSession, startSession } = await import("./student");

/** Logs in on a fresh browser and returns its cookies. */
async function device(id = "123456") {
  jar = new Map();
  await startSession(id);
  return jar;
}
const who = (browser: Map<string, string>) => ((jar = browser), currentStudentId());

describe("student sessions", () => {
  beforeEach(() => {
    rows = [];
    process.env.SUPABASE_SECRET_KEY = "test";
  });

  it("keeps two devices and signs the oldest out", async () => {
    const [a, b] = [await device(), await device()];
    expect(await who(a)).toBe("123456");
    const c = await device();
    expect(await who(a)).toBeNull();
    expect(await who(b)).toBe("123456");
    expect(await who(c)).toBe("123456");
  });

  it("does not count the same browser twice, and logging out frees its place", async () => {
    const a = await device();
    const b = await device();
    jar = b;
    await startSession("123456");
    expect(await who(a)).toBe("123456");
    const copy = new Map(b);
    jar = b;
    await endSession();
    expect(await who(copy)).toBeNull();
  });

  it("asks for the phone number from the third login in a day", async () => {
    for (let i = 0; i < 2; i++) {
      jar = new Map();
      expect(await attempt("12", "222222")).toMatchObject({ ok: true });
      await startSession("222222");
      await endSession(); // logging out does not reset the count
    }
    expect(await attempt("12", "222222")).toMatchObject({ reason: "phone" });
    expect(await attempt("12", "222222", "01999999999")).toMatchObject({ reason: "wrong-phone" });
    expect(await attempt("12", "222222", "+880 1712 345678")).toMatchObject({ ok: true });
  });
});
