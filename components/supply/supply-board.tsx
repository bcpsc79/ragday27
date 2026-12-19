"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Hash, ListFilter, RefreshCw, Type, X } from "lucide-react";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { Toaster } from "sonner";
import { time } from "@/lib/money";
import {
  MAX_RESULTS,
  createSearch,
  progress,
  standing,
  type Line,
  type RosterPayload,
  type Student,
} from "@/lib/supply";
import { StudentCard } from "./student-card";
import {
  useCollectMoney,
  useGive,
  useIdle,
  usePolling,
  useRoster,
  useUndo,
  type Me,
} from "./use-supply";

type Filter = "all" | "todo" | "done" | "unpaid";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All students" },
  { id: "todo", label: "To give" },
  { id: "done", label: "Done" },
  { id: "unpaid", label: "Unpaid" },
];

export function SupplyBoard({
  initial,
  me,
}: {
  initial: RosterPayload;
  me: Me;
}) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <Desk initial={initial} me={me} />
      <Toaster position="bottom-center" closeButton />
    </QueryClientProvider>
  );
}

function Desk({ initial, me }: { initial: RosterPayload; me: Me }) {
  const roster = useRoster(initial);
  const idle = useIdle();
  const poll = usePolling(idle);
  const give = useGive(me);
  const undo = useUndo();
  const collect = useCollectMoney();

  const [query, setQuery] = useState("");
  // The desk mostly searches by roll or ID, so the number pad comes first.
  const [numbers, setNumbers] = useState(true);
  const input = useRef<HTMLInputElement>(null);
  // Counts, tabs and activity stay hidden until asked for.
  const [more, setMore] = useState(false);
  // Nothing is listed until someone searches or opens a tab.
  const [filter, setFilter] = useState<Filter | null>(null);
  const [item, setItem] = useState<string | null>(null);
  const [limit, setLimit] = useState(MAX_RESULTS);

  const { students, supplied, recent } = roster.data;
  const search = useMemo(() => createSearch(students), [students]);
  const counts = useMemo(
    () => progress(students, supplied),
    [students, supplied],
  );
  const names = useMemo(
    () => new Map(students.map((student) => [student.id, student.name])),
    [students],
  );
  const products = useMemo(
    () =>
      new Map(
        students.flatMap((student) =>
          student.items.map((line) => [line.item, line.name] as const),
        ),
      ),
    [students],
  );

  // Typing stays instant while the list catches up in the background.
  const wanted = useDeferredValue(query);
  const browsing = Boolean(wanted.trim() || filter || item);

  const results = useMemo(() => {
    if (!browsing) return [];
    const found = wanted.trim() ? search(wanted, students.length) : students;
    return found.filter((student) => {
      const { remaining, complete, payable } = standing(student, supplied);
      if (item && !remaining.some((line) => line.item === item)) return false;
      if (filter === "todo") return payable && remaining.length > 0;
      if (filter === "done") return complete;
      if (filter === "unpaid") return !payable;
      return true;
    });
  }, [browsing, wanted, search, students, supplied, filter, item]);

  const shown = results.slice(0, limit);
  const reconnecting = poll.isError;

  const onGive = (student: Student, lines: Line[], allowUnpaid: boolean) =>
    give.mutate({
      student,
      items: lines.map(({ item: id, name }) => ({ item: id, name })),
      allowUnpaid,
    });

  const onCollect = (student: Student, delta: number) =>
    collect.mutate({ student, delta });

  const reset = () => setLimit(MAX_RESULTS);

  return (
    <>
      <div className="rd-supply-bar">
        <div className="rd-supply-search">
          <input
            type="search"
            value={query}
            ref={input}
            inputMode={numbers ? "numeric" : "text"}
            pattern={numbers ? "[0-9]*" : undefined}
            // Enter closes the keyboard so the results are in view.
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Roll, ID or name"
            aria-label="Search by roll, ID number or name"
            onChange={(event) => {
              setQuery(event.target.value);
              reset();
            }}
          />
          {query && (
            <button
              type="button"
              className="rd-admin-button"
              aria-label="Clear search"
              // Keep the keyboard open, so a new search can start at once.
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => {
                setQuery("");
                reset();
                input.current?.focus({ preventScroll: true });
              }}
            >
              <X size={18} aria-hidden />
            </button>
          )}
          <button
            type="button"
            className="rd-admin-button"
            aria-pressed={numbers}
            aria-label={
              numbers
                ? "Show the letters keyboard"
                : "Show the numbers keyboard"
            }
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => {
              setNumbers((on) => !on);
              // The phone only swaps keyboards when the box is focused again.
              const box = input.current;
              box?.blur();
              requestAnimationFrame(() => box?.focus({ preventScroll: true }));
            }}
          >
            {numbers ? (
              <Type size={18} aria-hidden />
            ) : (
              <Hash size={18} aria-hidden />
            )}
          </button>
          <button
            type="button"
            className="rd-admin-button"
            aria-pressed={more}
            aria-expanded={more}
            aria-label={
              more ? "Hide counts and lists" : "Show counts and lists"
            }
            onClick={() => {
              // Closing the panel also clears its tab, so no list is left stuck open.
              if (more) {
                setFilter(null);
                setItem(null);
                reset();
              }
              setMore((on) => !on);
            }}
          >
            <ListFilter size={18} aria-hidden />
          </button>
        </div>

        <div className="rd-supply-status" role="status">
          <span
            className="rd-supply-dot"
            data-live={reconnecting || idle ? "no" : "yes"}
            aria-hidden
          />
          {idle
            ? "Paused, touch to resume"
            : reconnecting
              ? "Reconnecting"
              : "Live"}
          <button
            type="button"
            className="rd-admin-button"
            aria-label="Load everything again"
            disabled={roster.isFetching}
            onClick={() => roster.refetch()}
          >
            <RefreshCw size={16} aria-hidden />
          </button>
        </div>
      </div>

      {more && (
        <>
          <div className="rd-supply-counts" aria-label="Given so far">
            {counts.map((row) => (
              <button
                type="button"
                key={row.item}
                className="rd-supply-count"
                aria-pressed={item === row.item}
                onClick={() => {
                  setItem((current) =>
                    current === row.item ? null : row.item,
                  );
                  reset();
                }}
              >
                <span>{row.name}</span>
                <strong>
                  {row.given}/{row.total}
                </strong>
                <progress value={row.given} max={row.total || 1} />
              </button>
            ))}
          </div>

          <div className="rd-supply-filters" role="group" aria-label="Show">
            {FILTERS.map((option) => (
              <button
                type="button"
                key={option.id}
                className="rd-admin-button"
                aria-pressed={filter === option.id}
                onClick={() => {
                  // Pressing the open tab again closes it.
                  setFilter((current) =>
                    current === option.id ? null : option.id,
                  );
                  reset();
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="rd-supply-results" aria-live="polite">
        {!students.length ? (
          <p>No orders yet. Students appear here as they register.</p>
        ) : !browsing ? null : !results.length ? (
          <p>Nobody matches. Check the roll or ID number.</p>
        ) : (
          <div className="rd-supply-list">
            {shown.map((student) => (
              <StudentCard
                key={student.id}
                student={student}
                supplied={supplied}
                me={me}
                onGive={onGive}
                onUndo={(target, line) =>
                  undo.mutate({ student: target, item: line.item })
                }
                onCollect={onCollect}
              />
            ))}
          </div>
        )}

        {results.length > shown.length && (
          <button
            type="button"
            className="rd-admin-button"
            onClick={() => setLimit((current) => current + MAX_RESULTS)}
          >
            Show more ({results.length - shown.length} left)
          </button>
        )}
      </div>

      {more && (
        <details className="rd-supply-recent">
          <summary>Recent activity</summary>
          {recent.length ? (
            <ul>
              {recent.map((event) => (
                <li key={event.id}>
                  {time(event.at)} {event.by}{" "}
                  {event.action === "give" ? "gave" : "took back"}{" "}
                  {products.get(event.item) ?? event.item}{" "}
                  {event.action === "give" ? "to" : "from"}{" "}
                  {names.get(event.reg) ?? "a student"}
                </li>
              ))}
            </ul>
          ) : (
            <p>Nothing has been given yet.</p>
          )}
        </details>
      )}
    </>
  );
}
