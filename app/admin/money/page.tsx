import { deleteAllocation, giveMoney, setCash } from "@/app/admin/actions";
import { MozButton, MozInputText, MozSelect } from "@/components/acorn/acorn";
import { ActionForm } from "@/components/admin/action-form";
import { Table, unwrap } from "@/components/admin/parts";
import { requireAdmin } from "@/lib/auth";
import { day, taka } from "@/lib/money";

type Manager = {
  id: string;
  full_name: string;
  active: boolean;
  balance: number;
};

type Allocation = {
  id: string;
  amount: number;
  note: string;
  created_at: string;
  manager: { full_name: string };
};

export default async function Money() {
  const { supabase } = await requireAdmin();
  const managers = unwrap<Manager[]>(
    await supabase
      .from("manager_balances")
      .select("id, full_name, active, balance")
      .eq("role", "manager")
      .order("full_name"),
  );
  const history = unwrap<Allocation[]>(
    await supabase
      .from("allocations")
      .select(
        "id, amount, note, created_at, manager:profiles!allocations_manager_id_fkey(full_name)",
      )
      .order("created_at", { ascending: false }),
  );
  const active = managers.filter((manager) => manager.active);

  return (
    <>
      <h1>Money</h1>
      <p>
        Hand over the cash or bKash yourself, then record it here. Use a minus
        amount when a manager gives money back.
      </p>
      {active.length ? (
        <ActionForm action={giveMoney} reset className="rd-admin-form">
          <MozSelect
            name="manager_id"
            label="Manager"
            options={active.map((manager) => ({
              value: manager.id,
              label: `${manager.full_name} (has ${taka(manager.balance)})`,
            }))}
          />
          <MozInputText
            name="amount"
            label="Amount (taka)"
            type="number"
            step={1}
            required
          />
          <MozInputText name="note" label="Note" maxLength={200} />
          <MozButton type="submit">Record money</MozButton>
        </ActionForm>
      ) : (
        <p>No managers yet. Add them on the Team page.</p>
      )}

      {active.length > 0 && (
        <>
          <h2>Set cash by hand</h2>
          <p>
            Count what a manager really holds and type it here. The gap is
            saved as a correction in the history.
          </p>
          <ActionForm action={setCash} reset className="rd-admin-form">
            <MozSelect
              name="manager_id"
              label="Manager"
              options={active.map((manager) => ({
                value: manager.id,
                label: `${manager.full_name} (shows ${taka(manager.balance)})`,
              }))}
            />
            <MozInputText
              name="counted"
              label="Cash they hold (taka)"
              type="number"
              min={0}
              step={1}
              required
            />
            <MozInputText name="note" label="Note" maxLength={150} />
            <MozButton type="submit">Set cash</MozButton>
          </ActionForm>
        </>
      )}

      <h2>History</h2>
      <Table
        empty="No money handed out yet."
        head={["Date", "Manager", "Amount", "Note", "Actions"]}
        rows={history.map((row) => ({
          key: row.id,
          cells: [
            day(row.created_at),
            row.manager.full_name,
            taka(row.amount),
            row.note,
            <ActionForm action={deleteAllocation} key="delete">
              <input type="hidden" name="id" value={row.id} />
              <button
                className="rd-admin-button"
                data-confirm="Delete this record? The manager’s balance will change."
              >
                Delete
              </button>
            </ActionForm>,
          ],
        }))}
      />
    </>
  );
}
