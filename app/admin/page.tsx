import Link from "next/link";
import { Table, Tiles, unwrap } from "@/components/admin/parts";
import { requireStaff } from "@/lib/auth";
import { taka } from "@/lib/money";

type Balance = {
  id: string;
  given: number;
  collected: number;
  spent: number;
  balance: number;
  waiting: number;
};

type Summary = {
  registered: number;
  paid: number;
  to_check: number;
  collected: number;
  spent: number;
  waiting: number;
  cash_due: number;
};

type Holder = {
  name: string;
  money_in: number;
  spent: number;
  holding: number;
};

export default async function Overview() {
  const { supabase, staff } = await requireStaff();

  if (staff.role === "senior_manager") {
    const [{ data: balanceData }, { count: registered }, { count: toCheck }, { data: paidRows }] =
      await Promise.all([
        supabase.from("manager_balances").select("*").eq("id", staff.id).single(),
        supabase
          .from("registrations")
          .select("*", { count: "exact", head: true })
          .neq("payment_status", "rejected"),
        supabase
          .from("registrations")
          .select("*", { count: "exact", head: true })
          .eq("payment_method", "bkash")
          .eq("payment_status", "submitted"),
        supabase
          .from("registrations")
          .select("paid_amount")
          .eq("payment_status", "paid"),
      ]);
    const mine = balanceData as Balance;
    const totalCollected = (paidRows ?? []).reduce(
      (sum, r) => sum + (r.paid_amount ?? 0),
      0,
    );
    const paidCount = paidRows?.length ?? 0;
    return (
      <>
        <h1>Overview</h1>
        <Tiles
          items={[
            { label: "Registered", value: registered ?? 0, count: true },
            { label: "Paid", value: paidCount, count: true },
            { label: "bKash pending", value: toCheck ?? 0, count: true },
            { label: "Total collected", value: totalCollected },
          ]}
        />
        <Tiles
          items={[
            { label: "Cash from students", value: mine?.collected ?? 0 },
            { label: "Given to you", value: mine?.given ?? 0 },
            { label: "Spent", value: mine?.spent ?? 0 },
            { label: "Left with you", value: mine?.balance ?? 0 },
          ]}
        />
        {(mine?.waiting ?? 0) !== 0 && (
          <p>
            Money from the admin is waiting for you to confirm.{" "}
            <Link href="/admin/money">Open Money</Link>
          </p>
        )}
      </>
    );
  }

  if (staff.role === "manager") {
    const { data: balanceData } = await supabase
      .from("manager_balances")
      .select("*")
      .eq("id", staff.id)
      .single();
    const mine = balanceData as Balance;
    return (
      <>
        <h1>Overview</h1>
        <Tiles
          items={[
            { label: "Cash from students", value: mine?.collected ?? 0 },
            { label: "Given to you", value: mine?.given ?? 0 },
            { label: "Spent", value: mine?.spent ?? 0 },
            { label: "Left with you", value: mine?.balance ?? 0 },
          ]}
        />
        {(mine?.waiting ?? 0) !== 0 && (
          <p>
            Money from the admin is waiting for you to confirm.{" "}
            <Link href="/admin/money">Open Money</Link>
          </p>
        )}
      </>
    );
  }

  const sum = unwrap<Summary>(
    await supabase.from("finance_summary").select("*").single(),
  );
  const holders = unwrap<Holder[]>(await supabase.rpc("public_holders"));
  const { expected } = unwrap<{ expected: number }>(
    await supabase.from("production_totals").select("expected").single(),
  );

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
          { label: "Expected from orders", value: expected },
          { label: "Came in", value: sum.collected },
          { label: "Spent", value: sum.spent },
          { label: "Left", value: sum.collected - sum.spent },
        ]}
      />
      {sum.waiting !== 0 && (
        <p>
          Waiting for managers to confirm: {taka(sum.waiting)}.{" "}
          <Link href="/admin/money">Open Money</Link>
        </p>
      )}

      <h2>Who has the money</h2>
      <Table
        empty="Nobody is holding money yet."
        head={["Name", "Money in", "Spent", "Holding"]}
        rows={holders.map((holder, index) => ({
          key: `${index}-${holder.name}`,
          cells: [
            holder.name,
            taka(holder.money_in),
            taka(holder.spent),
            taka(holder.holding),
          ],
        }))}
      />
    </>
  );
}
