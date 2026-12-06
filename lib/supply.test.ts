import { describe, expect, it } from "vitest";
import {
  applyEvents,
  createSearch,
  keyOf,
  progress,
  standing,
  toRoster,
  type RosterPayload,
  type Student,
  type SupplyEvent,
} from "./supply";

const tshirt = { item: "tshirt", name: "T-shirt", qty: 2, size: "M", style: null };
const cap = { item: "cap", name: "Cap", qty: 1, size: null, style: null };

const student = (over: Partial<Student>): Student => ({
  id: "r1",
  name: "Karim Hossain",
  nickname: null,
  section: "A",
  roll: "5",
  student_id: "100005",
  gender: "boy",
  status: "paid",
  items: [tshirt, cap],
  ...over,
});

const students = [
  student({}),
  student({ id: "r2", name: "Nusrat Jahan", nickname: "Nus", roll: "50", student_id: "100050", gender: "girl" }),
  student({ id: "r3", name: "Rafi Ahmed", section: "B", roll: "5", student_id: "200005", status: "unpaid" }),
];

const payload: RosterPayload = {
  cursor: 3,
  stamp: "s",
  students,
  supplied: [{ reg: "r1", item: "cap", by: "Sam", at: "t", override: false }],
  recent: [],
};

const event = (over: Partial<SupplyEvent>): SupplyEvent => ({
  id: 4,
  reg: "r1",
  item: "tshirt",
  action: "give",
  by: "Mina",
  at: "t2",
  override: false,
  ...over,
});

describe("applyEvents", () => {
  it("adds a give and moves the cursor", () => {
    const next = applyEvents(toRoster(payload), [event({})]);
    expect(next.supplied[keyOf("r1", "tshirt")].by).toBe("Mina");
    expect(next.cursor).toBe(4);
    expect(next.recent).toHaveLength(1);
  });

  it("removes on undo", () => {
    const next = applyEvents(toRoster(payload), [
      event({ id: 4, action: "undo", item: "cap" }),
    ]);
    expect(next.supplied[keyOf("r1", "cap")]).toBeUndefined();
  });

  it("applies a later event over an earlier one", () => {
    const next = applyEvents(toRoster(payload), [
      event({ id: 4 }),
      event({ id: 5, action: "undo" }),
      event({ id: 6, by: "Zoe" }),
    ]);
    expect(next.supplied[keyOf("r1", "tshirt")].by).toBe("Zoe");
    expect(next.cursor).toBe(6);
  });

  it("is safe to apply the same event twice", () => {
    const once = applyEvents(toRoster(payload), [event({})]);
    const twice = applyEvents(once, [event({})]);
    expect(twice.supplied).toEqual(once.supplied);
    expect(twice.recent).toHaveLength(1);
  });

  it("returns the same object when there is nothing new", () => {
    const roster = toRoster(payload);
    expect(applyEvents(roster, [])).toBe(roster);
  });

  it("keeps only the newest thirty in recent", () => {
    const many = Array.from({ length: 40 }, (_, i) => event({ id: 10 + i }));
    expect(applyEvents(toRoster(payload), many).recent).toHaveLength(30);
  });
});

describe("progress", () => {
  it("counts pieces and ignores students who have not paid", () => {
    const rows = progress(students, toRoster(payload).supplied);
    expect(rows.find((row) => row.item === "tshirt")).toMatchObject({ given: 0, total: 4 });
    expect(rows.find((row) => row.item === "cap")).toMatchObject({ given: 1, total: 2 });
  });
});

describe("standing", () => {
  it("lists what is left and whether the student is done", () => {
    const supplied = toRoster(payload).supplied;
    const first = standing(students[0], supplied);
    expect(first.remaining.map((line) => line.item)).toEqual(["tshirt"]);
    expect(first.complete).toBe(false);
    expect(first.payable).toBe(true);

    const done = applyEvents(toRoster(payload), [event({})]).supplied;
    expect(standing(students[0], done).complete).toBe(true);
    expect(standing(students[2], done).payable).toBe(false);
  });
});

describe("search", () => {
  const find = createSearch(students);

  it("finds a name with a typo", () => {
    expect(find("karm")[0]?.id).toBe("r1");
    expect(find("nusrt")[0]?.id).toBe("r2");
  });

  it("finds a nickname", () => {
    expect(find("nus")[0]?.id).toBe("r2");
  });

  it("finds an ID number without its leading zeros", () => {
    const withZeros = createSearch([
      student({ id: "z1", name: "Zed", roll: "9", student_id: "001541" }),
      student({ id: "z2", name: "Yan", roll: "8", student_id: "002222" }),
    ]);
    expect(withZeros("1541").map((s) => s.id)).toEqual(["z1"]);
    expect(withZeros("001541").map((s) => s.id)).toEqual(["z1"]);
  });

  it("puts the exact roll first, across sections", () => {
    expect(find("5").map((s) => s.id)).toEqual(["r1", "r3"]);
  });

  it("finds an ID number by its start", () => {
    expect(find("1000").map((s) => s.id)).toEqual(["r1", "r2"]);
    expect(find("200005").map((s) => s.id)).toEqual(["r3"]);
  });

  it("returns the list for an empty query and nothing for no match", () => {
    expect(find("")).toHaveLength(3);
    expect(find("zzzzzz")).toEqual([]);
  });
});
