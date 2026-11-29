import { Table, Tiles, unwrap } from "@/components/admin/parts";
import { requireStaff } from "@/lib/auth";
import { taka } from "@/lib/money";

type Balance = {
  id: string;
  full_name: string;
  role: string;
  given: number;
  collected: number;
  spent: number;
  pending: number;
  balance: number;
};

type Summary = {
  registered: number;
  paid: number;
  to_check: number;
  collected: number;
  spent: number;
  pending: number;
  with_managers: number;
  cash_due: number;
};

export default async function Overview() {
  const { supabase, staff } = await requireStaff();
  const balances = unwrap<Balance[]>(
    await supabase.from("manager_balances").select("*").order("full_name"),
  );

  if (staff.role !== "admin") {
    const mine = balances.find((row) => row.id === staff.id)!;
    return (
      <>
        <h1>Your money</h1>
        <Tiles
          items={[
            { label: "Given to you", value: mine.given },
            { label: "Cash from students", value: mine.collected },
            { label: "Spent and approved", value: mine.spent },
            { label: "Waiting for approval", value: mine.pending },
            { label: "Left with you", value: mine.balance },
          ]}
        />
      </>
    );
  }

  const sum = unwrap<Summary>(
    await supabase.from("finance_summary").select("*").single(),
  );
  const managers = balances.filter((row) => row.role === "manager");

  return (
    <>
      <h1>Overview</h1>
      <Tiles
        items={[
          { label: "Registered", value: sum.registered, count: true },
          { label: "Paid", value: sum.paid, count: true },
          { label: "bKash to check", value: sum.to_check, count: true },
          { label: "Cash to collect", value: sum.cash_due, count: true },
        ]}
      />
      <Tiles
        items={[
          { label: "Collected", value: sum.collected },
          { label: "Spent", value: sum.spent },
          { label: "With managers", value: sum.with_managers },
          {
            label: "With admin",
            value: sum.collected - sum.spent - sum.with_managers,
          },
        ]}
      />
      <p>Expenses waiting for approval: {taka(sum.pending)}</p>

      <h2>Managers</h2>
      <Table
        empty="No managers yet. Add them on the Team page."
        head={["Name", "Given", "Cash taken", "Spent", "Waiting", "Left"]}
        rows={managers.map((row) => ({
          key: row.id,
          cells: [
            row.full_name,
            taka(row.given),
            taka(row.collected),
            taka(row.spent),
            taka(row.pending),
            taka(row.balance),
          ],
        }))}
      />
    </>
  );
}
