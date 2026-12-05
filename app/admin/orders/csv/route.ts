import { requireAdmin } from "@/lib/auth";

// Opened in a spreadsheet, so a cell can't start like a formula.
const cell = (value: unknown) => {
  const text = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

const csv = (head: string[], rows: unknown[][]) =>
  [head, ...rows].map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";

type Item = {
  style: string | null;
  size: string | null;
  qty: number;
  product: { name: string; sort: number } | null;
};

export async function GET(request: Request) {
  const { supabase } = await requireAdmin();
  const view = new URL(request.url).searchParams.get("view");

  let body: string;
  if (view === "students") {
    const { data, error } = await supabase
      .from("registrations")
      .select(
        "student_id, full_name, section, roll, gender, food, white_shirt_size, total_due, paid_amount, payment_status, items:order_items(style, size, qty, product:products(name, sort))",
      )
      .eq("legacy", false)
      .neq("payment_status", "rejected")
      .order("section")
      .order("roll");
    if (error) return new Response(error.message, { status: 500 });
    body = csv(
      ["ID", "Name", "Section", "Roll", "Gender", "Food", "White shirt", "Items", "Due", "Paid", "Status"],
      data.map((r) => [
        r.student_id,
        r.full_name,
        r.section,
        r.roll,
        r.gender,
        r.food ? "yes" : "no",
        r.white_shirt_size,
        (r.items as unknown as Item[])
          .toSorted((a, b) => (a.product?.sort ?? 0) - (b.product?.sort ?? 0))
          .map(
            (i) =>
              `${[i.product?.name, i.style, i.size].filter(Boolean).join(" ")} x${i.qty}`,
          )
          .join("; "),
        r.total_due,
        r.paid_amount,
        r.payment_status,
      ]),
    );
  } else {
    const { data, error } = await supabase
      .from("order_summary")
      .select("*")
      .order("sort");
    if (error) return new Response(error.message, { status: 500 });
    body = csv(
      ["Item", "Style", "Size", "Pieces", "Pieces, paid"],
      data.map((r) => [r.name, r.style, r.size, r.pieces, r.pieces_paid]),
    );
  }

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rag-day-27-${view === "students" ? "students" : "orders"}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
