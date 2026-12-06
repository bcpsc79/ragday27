"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

const STATUSES = [
  { value: "", label: "Needs action" },
  { value: "all", label: "Everyone" },
  { value: "paid", label: "Paid" },
  { value: "rejected", label: "Rejected" },
];

/** Search box and status filter. They change the address, the server does the rest. */
export function StudentSearch() {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [text, setText] = useState(params.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const go = (next: { q?: string; status?: string }) => {
    const query = new URLSearchParams();
    const q = (next.q ?? params.get("q") ?? "").trim();
    const status = next.status ?? params.get("status") ?? "";
    if (q) query.set("q", q);
    if (status) query.set("status", status);
    start(() =>
      router.replace(`${path}${query.size ? `?${query}` : ""}`, {
        scroll: false,
      }),
    );
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <form
      className="rd-admin-search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        clearTimeout(timer.current);
        go({ q: text });
      }}
    >
      <input
        type="search"
        value={text}
        placeholder="Name, roll, ID, phone or email"
        aria-label="Search students"
        autoComplete="off"
        enterKeyHint="search"
        onChange={(event) => {
          setText(event.target.value);
          clearTimeout(timer.current);
          // Wait for a pause in typing, so each key is not a request.
          timer.current = setTimeout(() => go({ q: event.target.value }), 300);
        }}
      />
      <select
        aria-label="Show"
        value={params.get("status") ?? (params.get("q") ? "all" : "")}
        onChange={(event) => go({ status: event.target.value })}
      >
        {STATUSES.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <button
        type="submit"
        className="rd-admin-button"
        aria-label="Search"
        aria-busy={pending}
      >
        <Search size={16} aria-hidden />
      </button>
    </form>
  );
}
