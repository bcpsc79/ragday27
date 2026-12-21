// Supply desk logic shared by the page and its tests. No React and no network,
// so every rule here can be tested on its own.
import Fuse from "fuse.js";

/** The girls' white shirt is not a product row, so it has a fixed item id. */
export const WHITE_SHIRT = "white-shirt";

/** Most students shown at once. Search narrows the rest. */
export const MAX_RESULTS = 40;
/** Newest hand outs kept for the activity list. */
export const MAX_RECENT = 30;

export type Line = {
  item: string;
  name: string;
  qty: number;
  size: string | null;
  style: string | null;
};

export type PaymentStatus = "unpaid" | "submitted" | "paid" | "rejected";

export type Student = {
  id: string;
  name: string;
  nickname: string | null;
  section: string;
  roll: string;
  student_id: string | null;
  gender: "boy" | "girl" | null;
  status: PaymentStatus;
  paid_amount?: number | null;
  total_due?: number | null;
  payment_method?: string | null;
  payment_note?: string | null;
  items: Line[];
};

export type Given = {
  reg: string;
  item: string;
  by: string;
  at: string;
  override: boolean;
};

export type SupplyEvent = Given & {
  id: number;
  action: "give" | "undo";
};

/** The roster as the database sends it. */
export type RosterPayload = {
  cursor: number;
  stamp: string;
  students: Student[];
  supplied: Given[];
  recent: SupplyEvent[];
};

export type PollPayload = {
  stamp: string;
  reset: boolean;
  events: SupplyEvent[];
};

export type Supplied = Record<string, Given>;

/** What the page keeps: the roster with hand outs indexed for lookup. */
export type Roster = Omit<RosterPayload, "supplied"> & { supplied: Supplied };

/** Why the database refused a hand out. */
export type Refusal =
  | { reason: "missing" | "not_ordered" | "unpaid" | "none" }
  | { reason: "taken"; by: string; at: string };

export type Answer = ({ ok: true } | ({ ok: false } & Refusal)) & {
  given?: number;
};

export const keyOf = (reg: string, item: string) => `${reg}:${item}`;

export function toRoster(payload: RosterPayload): Roster {
  return {
    ...payload,
    supplied: Object.fromEntries(
      payload.supplied.map((given) => [keyOf(given.reg, given.item), given]),
    ),
  };
}

/**
 * Applies events in order. An event already seen leaves the same state, so the
 * phone's own tap coming back from the database changes nothing.
 */
export function applyEvents(roster: Roster, events: SupplyEvent[]): Roster {
  if (!events.length) return roster;
  const supplied = { ...roster.supplied };
  for (const event of events) {
    const key = keyOf(event.reg, event.item);
    if (event.action === "give") {
      supplied[key] = {
        reg: event.reg,
        item: event.item,
        by: event.by,
        at: event.at,
        override: event.override,
      };
    } else {
      delete supplied[key];
    }
  }
  const seen = new Set(roster.recent.map((event) => event.id));
  const fresh = events.filter((event) => !seen.has(event.id)).reverse();
  return {
    ...roster,
    cursor: Math.max(roster.cursor, ...events.map((event) => event.id)),
    supplied,
    recent: [...fresh, ...roster.recent].slice(0, MAX_RECENT),
  };
}

export type Progress = {
  item: string;
  name: string;
  given: number;
  total: number;
};

/**
 * Pieces handed out against pieces ordered, per item. Only paid students count
 * toward the total, because only they can be served.
 */
export function progress(students: Student[], supplied: Supplied): Progress[] {
  const rows = new Map<string, Progress>();
  for (const student of students) {
    if (student.status !== "paid") continue;
    for (const line of student.items) {
      const row = rows.get(line.item) ?? {
        item: line.item,
        name: line.name,
        given: 0,
        total: 0,
      };
      row.total += line.qty;
      if (supplied[keyOf(student.id, line.item)]) row.given += line.qty;
      rows.set(line.item, row);
    }
  }
  return [...rows.values()];
}

export type Standing = {
  /** Items not handed out yet. */
  remaining: Line[];
  /** Every item is out. */
  complete: boolean;
  /** Can be served: paid. */
  payable: boolean;
};

export function standing(student: Student, supplied: Supplied): Standing {
  const remaining = student.items.filter(
    (line) => !supplied[keyOf(student.id, line.item)],
  );
  return {
    remaining,
    complete: student.items.length > 0 && remaining.length === 0,
    payable: student.status === "paid",
  };
}

const DIGITS = /^\d+$/;

const sameId = (id: string | null | undefined, text: string) =>
  Boolean(id) && Number(id) === Number(text);

const idMatches = (id: string | null | undefined, text: string) =>
  Boolean(id) &&
  (id!.startsWith(text) || id!.endsWith(text) || sameId(id, text));

/**
 * Finds students by name, nickname or section, or by roll and ID number when
 * the query is digits. Build once per roster, then call for every keystroke.
 */
export function createSearch(students: Student[]) {
  const fuse = new Fuse(students, {
    keys: [
      { name: "name", weight: 3 },
      { name: "nickname", weight: 2 },
      { name: "section", weight: 1 },
    ],
    threshold: 0.35,
    ignoreLocation: true,
    minMatchCharLength: 2,
  });

  return (query: string, limit = MAX_RESULTS): Student[] => {
    const text = query.trim();
    if (!text) return students.slice(0, limit);

    if (DIGITS.test(text)) {
      const matches = students.filter(
        (student) =>
          student.roll === text ||
          Number(student.roll) === Number(text) ||
          // ID numbers carry leading zeros, so 1541 finds 001541.
          idMatches(student.student_id, text),
      );
      // An exact roll is what a person at the desk means by a short number.
      matches.sort(
        (a, b) =>
          Number(b.roll === text) - Number(a.roll === text) ||
          Number(sameId(b.student_id, text)) -
            Number(sameId(a.student_id, text)) ||
          a.section.localeCompare(b.section),
      );
      return matches.slice(0, limit);
    }

    return fuse.search(text, { limit }).map((result) => result.item);
  };
}
