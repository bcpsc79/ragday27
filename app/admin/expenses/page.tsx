import { deleteExpense, reviewExpense } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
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
  status: "pending" | "approved" | "rejected";
  review_note: string;
  receipt_url: string | null;
  manager: { full_name: string };
};

const ORDER = { pending: 0, approved: 1, rejected: 2 };

export default async function Expenses() {
  const { supabase, staff } = await requireStaff();
  const admin = staff.role === "admin";
  const expenses = unwrap<Expense[]>(
    await supabase
      .from("expenses")
      .select("*, manager:profiles!expenses_manager_id_fkey(full_name)")
      .order("spent_on", { ascending: false }),
  ).sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  const managers = admin
    ? unwrap<{ id: string; full_name: string }[]>(
        await supabase
          .from("manager_balances")
          .select("id, full_name")
          .eq("role", "manager")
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
          ? "Your own expenses count at once, and so do ones you add for a manager. Managers’ own expenses wait for you."
          : "Each expense counts after the admin approves it. To fix a waiting one, delete it and add it again."}
      </p>
      <ExpenseForm today={today} managers={managers} />

      <h2>{admin ? "All expenses" : "Your expenses"}</h2>
      <Table
        empty="No expenses yet."
        head={["Date", "Spent on", "By", "Amount", "Status", "Actions"]}
        rows={expenses.map((expense) => {
          const id = <input type="hidden" name="id" value={expense.id} />;
          const pending = expense.status === "pending";
          return {
            key: expense.id,
            cells: [
              day(expense.spent_on),
              <>
                <strong>{expense.title}</strong>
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
              taka(expense.amount),
              <>
                <Tag>{expense.status}</Tag>
                {expense.review_note && (
                  <>
                    <br />
                    {expense.review_note}
                  </>
                )}
              </>,
              <>
                {admin && pending && (
                  <ActionForm action={reviewExpense}>
                    {id}
                    <input
                      name="review_note"
                      maxLength={200}
                      aria-label="Note"
                      placeholder="Note"
                    />
                    <button
                      className="rd-admin-button rd-admin-button--solid"
                      name="status"
                      value="approved"
                    >
                      Approve
                    </button>
                    <button
                      className="rd-admin-button"
                      name="status"
                      value="rejected"
                    >
                      Reject
                    </button>
                  </ActionForm>
                )}
                {(admin || pending) && (
                  <ActionForm action={deleteExpense}>
                    {id}
                    <button
                      className="rd-admin-button"
                      data-confirm={`Delete “${expense.title}”?`}
                    >
                      Delete
                    </button>
                  </ActionForm>
                )}
              </>,
            ],
          };
        })}
      />
    </>
  );
}
