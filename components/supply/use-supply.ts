"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { time } from "@/lib/money";
import {
  applyEvents,
  keyOf,
  toRoster,
  type Answer,
  type Given,
  type Roster,
  type RosterPayload,
  type Student,
} from "@/lib/supply";
import {
  collectMoney,
  fetchPoll,
  fetchRoster,
  giveAll,
  giveItem,
  undoItem,
} from "@/lib/supply-api";

/** How often each phone asks what changed. */
export const POLL_MS = 2000;

/** With no touch, key or mouse for this long, the desk stops asking. */
export const IDLE_MS = 2 * 60 * 1000;

const ROSTER = ["supply", "roster"] as const;
const POLL = ["supply", "poll"] as const;

export type Me = { name: string; admin: boolean };

/** The roster is loaded once on the server, then kept fresh by polling. */
export function useRoster(initial: RosterPayload) {
  return useQuery({
    queryKey: ROSTER,
    queryFn: fetchRoster,
    initialData: () => toRoster(initial),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
}

/**
 * True once nobody has touched the page for IDLE_MS. Any touch, key, mouse
 * move or return to the tab clears it. Costs one timer, no polling.
 */
export function useIdle(after = IDLE_MS) {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const wake = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), after);
    };
    const events = ["pointerdown", "keydown", "scroll", "touchstart", "visibilitychange"];
    wake();
    events.forEach((name) =>
      window.addEventListener(name, wake, { passive: true, capture: true }),
    );
    return () => {
      clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, wake, true));
    };
  }, [after]);
  return idle;
}

/**
 * Asks for events after the last one seen and applies them. If the roster
 * itself changed (a payment, a new order) or this phone fell far behind, it
 * loads the roster again instead.
 */
export function usePolling(paused = false) {
  const client = useQueryClient();
  return useQuery({
    // The pause is part of the key, so waking up asks again at once.
    queryKey: [...POLL, paused],
    enabled: !paused,
    queryFn: async () => {
      const roster = client.getQueryData<Roster>(ROSTER);
      if (!roster) return null;
      const poll = await fetchPoll(roster.cursor);
      if (poll.reset || poll.stamp !== roster.stamp) {
        await client.invalidateQueries({ queryKey: ROSTER });
      } else {
        client.setQueryData<Roster>(ROSTER, (current) =>
          current ? applyEvents(current, poll.events) : current,
        );
      }
      return Date.now();
    },
    refetchInterval: paused ? false : POLL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    // A failed ask is simply asked again at the next tick.
    retry: false,
    gcTime: 0,
  });
}

type Previous = Record<string, Given | undefined>;

/** Changes the roster at once and remembers what each key held before. */
function optimistic(
  client: QueryClient,
  changes: Record<string, Given | null>,
): Previous {
  const previous: Previous = {};
  client.setQueryData<Roster>(ROSTER, (roster) => {
    if (!roster) return roster;
    const supplied = { ...roster.supplied };
    for (const [key, next] of Object.entries(changes)) {
      previous[key] = supplied[key];
      if (next) supplied[key] = next;
      else delete supplied[key];
    }
    return { ...roster, supplied };
  });
  return previous;
}

function restore(client: QueryClient, previous: Previous) {
  client.setQueryData<Roster>(ROSTER, (roster) => {
    if (!roster) return roster;
    const supplied = { ...roster.supplied };
    for (const [key, before] of Object.entries(previous)) {
      if (before) supplied[key] = before;
      else delete supplied[key];
    }
    return { ...roster, supplied };
  });
}

const buzz = (pattern: number | number[]) => navigator.vibrate?.(pattern);

function refusal(answer: Extract<Answer, { ok: false }>, student: Student) {
  switch (answer.reason) {
    case "taken":
      return `Already given by ${answer.by} at ${time(answer.at)}.`;
    case "unpaid":
      return `${student.name} has not paid yet. Nothing was given.`;
    case "not_ordered":
      return `${student.name} did not order that.`;
    case "none":
      return "That was not given, so there is nothing to undo.";
    default:
      return `${student.name} was not found. Reload the page.`;
  }
}

const failed = () =>
  toast.error("No connection. Nothing was saved. Try again.");

type GiveVars = {
  student: Student;
  items: { item: string; name: string }[];
  allowUnpaid: boolean;
};

/**
 * Give one item or all that are left. The screen changes at once and goes
 * back if the database says no. Someone else's tap that landed first replaces
 * the guess with their name.
 */
export function useGive(me: Me) {
  const client = useQueryClient();
  const undo = useUndo();

  return useMutation({
    mutationFn: ({ student, items, allowUnpaid }: GiveVars) =>
      items.length === 1
        ? giveItem(student.id, items[0].item, allowUnpaid)
        : giveAll(student.id, allowUnpaid),

    onMutate: async ({ student, items, allowUnpaid }) => {
      await client.cancelQueries({ queryKey: POLL });
      const at = new Date().toISOString();
      return optimistic(
        client,
        Object.fromEntries(
          items.map(({ item }) => [
            keyOf(student.id, item),
            { reg: student.id, item, by: me.name, at, override: allowUnpaid },
          ]),
        ),
      );
    },

    onSuccess: (answer, { student, items }, previous) => {
      if (answer.ok) {
        buzz(30);
        toast.success(
          items.length === 1
            ? `${student.name}: ${items[0].name} given`
            : `${student.name}: all ${items.length} items given`,
          {
            duration: 6000,
            action: {
              label: "Undo",
              onClick: () =>
                items.forEach(({ item }) =>
                  undo.mutate({ student, item }),
                ),
            },
          },
        );
        return;
      }
      buzz([60, 40, 60]);
      restore(client, previous!);
      if (answer.reason === "taken") {
        // Show who really has it, until the next poll confirms.
        optimistic(client, {
          [keyOf(student.id, items[0].item)]: {
            reg: student.id,
            item: items[0].item,
            by: answer.by,
            at: answer.at,
            override: false,
          },
        });
      }
      toast.warning(refusal(answer, student));
    },

    onError: (_error, _vars, previous) => {
      buzz([60, 40, 60]);
      if (previous) restore(client, previous);
      failed();
    },
  });
}

type UndoVars = { student: Student; item: string };

export function useUndo() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: ({ student, item }: UndoVars) => undoItem(student.id, item),

    onMutate: async ({ student, item }) => {
      await client.cancelQueries({ queryKey: POLL });
      return optimistic(client, { [keyOf(student.id, item)]: null });
    },

    onSuccess: (answer, { student }, previous) => {
      if (answer.ok) {
        buzz(20);
        return;
      }
      restore(client, previous!);
      toast.warning(refusal(answer, student));
    },

    onError: (_error, _vars, previous) => {
      if (previous) restore(client, previous);
      failed();
    },
  });
}

type CollectVars = { student: Student; delta: number };

function adjustPaidAmount(client: QueryClient, reg: string, delta: number) {
  client.setQueryData<Roster>(ROSTER, (roster) => {
    if (!roster) return roster;
    return {
      ...roster,
      students: roster.students.map((s) =>
        s.id === reg
          ? { ...s, paid_amount: (s.paid_amount ?? 0) + delta }
          : s,
      ),
    };
  });
}

export function useCollectMoney() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: ({ student, delta }: CollectVars) =>
      collectMoney(student.id, delta),

    onMutate: ({ student, delta }) => {
      adjustPaidAmount(client, student.id, delta);
    },

    onSuccess: (answer, { student, delta }) => {
      if (!answer.ok) {
        adjustPaidAmount(client, student.id, -delta);
        toast.warning("Could not record. Student may not be marked as paid.");
        return;
      }
      buzz(30);
      toast.success(
        delta > 0
          ? `Collected ৳${delta} from ${student.name}`
          : `Change of ৳${-delta} given to ${student.name}`,
      );
    },

    onError: (_error, { student, delta }) => {
      adjustPaidAmount(client, student.id, -delta);
      buzz([60, 40, 60]);
      failed();
    },
  });
}
