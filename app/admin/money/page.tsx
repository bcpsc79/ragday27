import {
  confirmTransfer,
  deleteAllocation,
  giveMoney,
  setCash,
  transferMoney,
} from "@/app/admin/actions";
import { MozButton, MozInputText, MozSelect } from "@/components/acorn/acorn";
import { ActionForm } from "@/components/admin/action-form";
import { Table, Tag, unwrap } from "@/components/admin/parts";
import { requireStaff } from "@/lib/auth";
import { day, taka } from "@/lib/money";

type Manager = {
  id: string;
  full_name: string;
  active: boolean;
  balance: number;
};

type Transfer = {
  id: string;
  amount: number;
  note: string;
  kind: "handover" | "correction" | "transfer";
  confirmed_at: string | null;
  created_at: string;
  manager: { full_name: string };
};

const SELECT =
  "id, amount, note, kind, confirmed_at, created_at, manager:profiles!allocations_manager_id_fkey(full_name)";

const KIND = { handover: "Hand over", correction: "Correction", transfer: "Transfer" };

/** What this row means in words, for the person it was recorded against. */
const what = (row: Transfer) => {
  if (row.kind === "correction") return "Correction";
  if (row.kind === "transfer") return row.amount > 0 ? "Transfer received" : "Transfer sent";
  return row.amount > 0 ? "Given to you" : "Handed back by you";
};

export default async function Money() {
  const { supabase, staff } = await requireStaff();
  const history = unwrap<Transfer[]>(
    await supabase
      .from("allocations")
      .select(SELECT)
      .order("created_at", { ascending: false }),
  );

  if (staff.role !== "admin") {
    const waiting = history.filter((row) => !row.confirmed_at);
    return (
      <>
        <h1>Money</h1>
        <p>
          When the admin gives you money or takes it back, it counts only after
          you confirm. Press Confirm once it has really happened.
        </p>
        {/* One form for the whole list, so the answer stays after a row leaves. */}
        <ActionForm action={confirmTransfer} className="rd-admin-list">
          <Table
            empty="Nothing is waiting for you to confirm."
            head={["Date", "What", "Amount", "Note", "Actions"]}
            rows={waiting.map((row) => ({
              key: row.id,
              cells: [
                day(row.created_at),
                what(row),
                taka(Math.abs(row.amount)),
                row.note,
                <button
                  className="rd-admin-button rd-admin-button--solid"
                  name="id"
                  value={row.id}
                  data-confirm={
                    row.amount > 0
                      ? `Did the admin give you ${taka(row.amount)}?`
                      : `Did you hand back ${taka(-row.amount)} to the admin?`
                  }
                  key="confirm"
                >
                  Confirm
                </button>,
              ],
            }))}
          />
        </ActionForm>

        <h2>History</h2>
        <Table
          empty="No money recorded for you yet."
          head={["Date", "What", "Amount", "Note"]}
          rows={history
            .filter((row) => row.confirmed_at)
            .map((row) => ({
              key: row.id,
              cells: [
                day(row.confirmed_at!),
                what(row),
                taka(row.amount),
                row.note,
              ],
            }))}
        />
      </>
    );
  }

  const managers = unwrap<Manager[]>(
    await supabase
      .from("manager_balances")
      .select("id, full_name, active, balance")
      .in("role", ["manager", "senior_manager"])
      .order("full_name"),
  );
  const active = managers.filter((manager) => manager.active);

  return (
    <>
      <h1>Money</h1>
      <p>
        Hand over the cash or bKash yourself, then record it here with a note.
        It counts once the manager confirms. Use a minus amount when a manager
        gives money back.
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
          <MozInputText
            name="note"
            label="Note"
            description="For example: cash in hand, or bKash."
            maxLength={200}
            required
          />
          <MozButton type="submit">Record money</MozButton>
        </ActionForm>
      ) : (
        <p>No managers yet. Add them on the Team page.</p>
      )}

      {active.length > 0 && (
        <>
          <h2>Transfer between managers</h2>
          <p>
            Record cash handed from one person to another. Both balances update
            at once — no confirmation needed.
          </p>
          <ActionForm action={transferMoney} reset className="rd-admin-form">
            <MozSelect
              name="from_id"
              label="From"
              options={active.map((manager) => ({
                value: manager.id,
                label: `${manager.full_name} (holds ${taka(manager.balance)})`,
              }))}
            />
            <MozSelect
              name="to_id"
              label="To"
              options={active.map((manager) => ({
                value: manager.id,
                label: `${manager.full_name} (holds ${taka(manager.balance)})`,
              }))}
            />
            <MozInputText
              name="amount"
              label="Amount (taka)"
              type="number"
              step={1}
              required
            />
            <MozInputText
              name="note"
              label="Note"
              description="For example: settling up, or handing over before the event."
              maxLength={150}
              required
            />
            <MozButton type="submit">Transfer</MozButton>
          </ActionForm>

          <h2>Correct a balance</h2>
          <p>
            Count what a manager really holds and type it here, with the reason
            for the gap. It counts at once and is shown on the public page.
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
            <MozInputText
              name="note"
              label="Reason"
              maxLength={150}
              required
            />
            <MozButton type="submit">Correct balance</MozButton>
          </ActionForm>
        </>
      )}

      <h2>History</h2>
      <Table
        empty="No money recorded yet."
        head={["Date", "Manager", "Type", "Amount", "Note", "Status", "Actions"]}
        rows={history.map((row) => ({
          key: row.id,
          cells: [
            day(row.created_at),
            row.manager.full_name,
            KIND[row.kind],
            taka(row.amount),
            row.note,
            row.confirmed_at ? (
              <Tag key="status">confirmed</Tag>
            ) : (
              <Tag key="status">waiting</Tag>
            ),
            row.confirmed_at ? null : (
              <ActionForm action={deleteAllocation} key="delete">
                <input type="hidden" name="id" value={row.id} />
                <button
                  className="rd-admin-button"
                  data-confirm="Delete this record? The manager has not confirmed it yet."
                >
                  Delete
                </button>
              </ActionForm>
            ),
          ],
        }))}
      />
    </>
  );
}
