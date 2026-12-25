import { voidExpense } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { ExpenseEditor } from "@/components/admin/expense-editor";
import { ExpenseForm } from "@/components/admin/expense-form";
import { ImageViewer } from "@/components/image-viewer";
import { Table, Tag, unwrap } from "@/components/admin/parts";
import { requireStaff } from "@/lib/auth";
import { day, taka } from "@/lib/money";

type Expense = {
  id: string;
  manager_id: string;
  title: string;
  category: string;
  amount: number;
  spent_on: string;
  void_reason: string | null;
  receipt_url: string | null;
  manager: { full_name: string };
};

export default async function Expenses() {
  const { supabase, staff } = await requireStaff();
  const admin = staff.role === "admin";
  const expenses = unwrap<Expense[]>(
    await supabase
      .from("expenses")
      .select("*, manager:profiles!expenses_manager_id_fkey(full_name)")
      .order("spent_on", { ascending: false })
      .order("created_at", { ascending: false }),
  );
  const managers = admin
    ? unwrap<{ id: string; full_name: string }[]>(
        await supabase
          .from("manager_balances")
          .select("id, full_name")
          .in("role", ["manager", "senior_manager"])
          .eq("active", true)
          .order("full_name"),
      ).map((manager) => ({ value: manager.id, label: manager.full_name }))
    : [];
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
  }).format(new Date());

  return (
    <>
      <h1>Expenses</h1>
      <p>
        {admin
          ? "An expense counts as soon as it is added. Add the receipt photo now or later. Edit fixes a mistake. Void stops an expense from counting and keeps it on the public list, crossed out, with the reason."
          : "An expense counts as soon as you add it. Add the receipt photo if there is one. If you made a mistake, ask the admin to void it, then add it again."}
      </p>
      <ExpenseForm today={today} managers={managers} />

      <h2>{admin ? "All expenses" : "Your expenses"}</h2>
      <Table
        empty="No expenses yet."
        head={["Date", "Spent on", "By", "Amount", "Status", ...(admin ? ["Actions"] : [])]}
        rows={expenses.map((expense) => {
          const voided = expense.void_reason !== null;
          return {
            key: expense.id,
            cells: [
              day(expense.spent_on),
              <>
                <strong className={voided ? "rd-admin-struck" : undefined}>
                  {expense.title}
                </strong>
                <br />
                {expense.category}
                {expense.receipt_url && (
                  <>
                    <br />
                    <ImageViewer
                      src={expense.receipt_url}
                      alt={`Receipt for ${expense.title}`}
                      title={expense.title}
                    >
                      See receipt
                    </ImageViewer>
                  </>
                )}
              </>,
              expense.manager.full_name,
              <span className={voided ? "rd-admin-struck" : undefined} key="amount">
                {taka(expense.amount)}
              </span>,
              <>
                <Tag>{voided ? "voided" : "counted"}</Tag>
                {expense.void_reason && (
                  <>
                    <br />
                    {expense.void_reason}
                  </>
                )}
              </>,
              ...(admin
                ? [
                    voided ? null : (
                      <div key="actions">
                        <ExpenseEditor expense={expense} />
                        <ActionForm action={voidExpense}>
                          <input type="hidden" name="id" value={expense.id} />
                          <input
                            name="reason"
                            maxLength={200}
                            aria-label="Reason"
                            placeholder="Why void it?"
                            required
                          />
                          <button
                            className="rd-admin-button"
                            data-confirm={`Void “${expense.title}”? It will stop counting and stay on the public list.`}
                          >
                            Void
                          </button>
                        </ActionForm>
                      </div>
                    ),
                  ]
                : []),
            ],
          };
        })}
      />
    </>
  );
}
