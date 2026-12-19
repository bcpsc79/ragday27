"use client";

// The supply desk's calls to the database. Each is one function in Postgres,
// so a tap is one round trip and the rules live in one place.
import { createClient } from "@/lib/supabase/client";
import {
  toRoster,
  type Answer,
  type PollPayload,
  type Roster,
  type RosterPayload,
} from "@/lib/supply";

function check<T>(result: { data: T | null; error: { message: string } | null }) {
  if (result.error || result.data === null) {
    throw new Error(result.error?.message ?? "No answer from the server.");
  }
  return result.data;
}

export async function fetchRoster(): Promise<Roster> {
  const result = await createClient().rpc("supply_roster");
  return toRoster(check(result) as RosterPayload);
}

/** A GET, so it is cheap to repeat and not counted as a form submission. */
export async function fetchPoll(after: number): Promise<PollPayload> {
  const result = await createClient().rpc("supply_poll", { after }, { get: true });
  return check(result) as PollPayload;
}

export async function giveItem(reg: string, item: string, allowUnpaid: boolean) {
  const result = await createClient().rpc("give_item", {
    reg_id: reg,
    item_id: item,
    allow_unpaid: allowUnpaid,
  });
  return check(result) as Answer;
}

export async function giveAll(reg: string, allowUnpaid: boolean) {
  const result = await createClient().rpc("give_all", {
    reg_id: reg,
    allow_unpaid: allowUnpaid,
  });
  return check(result) as Answer;
}

export async function undoItem(reg: string, item: string) {
  const result = await createClient().rpc("undo_item", {
    reg_id: reg,
    item_id: item,
  });
  return check(result) as Answer;
}

export async function collectMoney(reg: string, delta: number) {
  const result = await createClient().rpc("collect_money", {
    reg_id: reg,
    delta,
  });
  return check(result) as { ok: boolean; reason?: string; paid_amount?: number };
}
