import { ReactNode } from "react";
import { taka } from "@/lib/money";

export function Tiles({
  items,
}: {
  items: { label: string; value: number; count?: boolean }[];
}) {
  return (
    <div className="rd-admin-tiles">
      {items.map((item) => (
        <p className="rd-admin-tile" key={item.label}>
          <strong>{item.count ? item.value : taka(item.value)}</strong>
          <span>{item.label}</span>
        </p>
      ))}
    </div>
  );
}

export function Avatar({ url }: { url: string | null }) {
  if (!url) return null;
  // The name is always written next to it, so the picture needs no text.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="rd-admin-avatar" src={url} alt="" />;
}

export function Table({
  head,
  empty,
  rows,
}: {
  head: string[];
  empty: string;
  rows: { key: string; cells: ReactNode[] }[];
}) {
  if (!rows.length) return <p>{empty}</p>;
  return (
    <div className="rd-admin-table">
      <table>
        <thead>
          <tr>
            {head.map((title) => (
              <th key={title}>{title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              {row.cells.map((cell, index) => (
                <td key={index}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const TONES: Record<string, string> = {
  counted: " rd-admin-tag--good",
  confirmed: " rd-admin-tag--good",
  approved: " rd-admin-tag--good",
  paid: " rd-admin-tag--good",
  supplied: " rd-admin-tag--good",
  on: " rd-admin-tag--good",
  voided: " rd-admin-tag--bad",
  rejected: " rd-admin-tag--bad",
  off: " rd-admin-tag--bad",
};

export function Tag({ children }: { children: string }) {
  return (
    <span className={`rd-admin-tag${TONES[children] ?? ""}`}>{children}</span>
  );
}

/** Supabase answers with an error object. Surface it instead of an empty page. */
export function unwrap<T>(result: {
  data: unknown;
  error: { message: string } | null;
}): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}
