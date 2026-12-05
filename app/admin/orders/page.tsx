import Link from "next/link";
import { Table, Tiles, unwrap } from "@/components/admin/parts";
import { requireAdmin } from "@/lib/auth";

type Row = {
  product_id: string;
  name: string;
  sort: number;
  style: string | null;
  size: string | null;
  pieces: number;
  pieces_paid: number;
  students: number;
};

type Totals = {
  orders: number;
  legacy: number;
  food_yes: number;
  food_no: number;
  expected: number;
  paid: number;
};

export default async function Orders() {
  const { supabase } = await requireAdmin();
  const [rows, totals] = await Promise.all([
    supabase.from("order_summary").select("*"),
    supabase.from("production_totals").select("*").single(),
  ]);
  const summary = unwrap<Row[]>(rows).sort(
    (a, b) =>
      a.sort - b.sort ||
      (a.style ?? "").localeCompare(b.style ?? "") ||
      sizeRank(a.size) - sizeRank(b.size),
  );
  const t = unwrap<Totals>(totals);

  return (
    <>
      <h1>Orders</h1>
      <p>
        What to order from the printer. Rejected registrations are left out.
        Registrations made before orders opened ({t.legacy}) have no order and
        are not counted here, only in the money. Use your browser’s print to
        print this page.
      </p>
      <Tiles
        items={[
          { label: "Orders", value: t.orders, count: true },
          { label: "Food yes", value: t.food_yes, count: true },
          { label: "Food no", value: t.food_no, count: true },
          { label: "Expected", value: t.expected },
          { label: "Paid so far", value: t.paid },
        ]}
      />
      <p>
        <Link href="/admin/orders/csv?view=summary">Download this list (CSV)</Link>
        {" | "}
        <Link href="/admin/orders/csv?view=students">
          Download every student’s order (CSV)
        </Link>
      </p>
      <Table
        empty="Nobody has ordered yet."
        head={["Item", "Style", "Size", "Pieces", "Pieces, paid"]}
        rows={summary.map((row) => ({
          key: `${row.product_id}|${row.style}|${row.size}`,
          cells: [
            row.name,
            row.style ?? "",
            row.size ?? "",
            row.pieces,
            row.pieces_paid,
          ],
        }))}
      />
    </>
  );
}

const SIZES = ["S", "M", "L", "XL", "XXL"];
const sizeRank = (size: string | null) => (size ? SIZES.indexOf(size) : -1);
