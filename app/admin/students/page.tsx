import { deleteRegistration, setPayment } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { Table, Tag, unwrap } from "@/components/admin/parts";
import { requireAdmin } from "@/lib/auth";
import { taka } from "@/lib/money";

type Student = {
  id: string;
  full_name: string;
  nickname: string | null;
  section: string;
  roll: string;
  phone: string;
  email: string;
  shirt_size: string;
  payment_method: "bkash" | "cash";
  receiver: { full_name: string } | null;
  payee: { full_name: string } | null;
  bkash_number: string | null;
  payment_ref: string | null;
  payment_status: "unpaid" | "submitted" | "paid" | "rejected";
  payment_note: string;
  paid_amount: number | null;
};

// Payments waiting for a check come first.
const ORDER = { submitted: 0, unpaid: 1, rejected: 2, paid: 3 };
const LABEL = {
  submitted: "to check",
  unpaid: "unpaid",
  rejected: "rejected",
  paid: "paid",
};

// One form for every payment button, so it stays on screen and can report
// whether the email went out. Approve asks first because Enter triggers it.
function Actions({ student, fee }: { student: Student; fee: number }) {
  const id = <input type="hidden" name="id" value={student.id} />;
  const paid = student.payment_status === "paid";
  const rejected = student.payment_status === "rejected";
  return (
    <>
      <ActionForm action={setPayment}>
        {id}
        {!paid && (
          <>
            <input
              name="amount"
              type="number"
              min={1}
              step={1}
              defaultValue={fee || undefined}
              aria-label="Amount received"
              placeholder="Amount"
            />
            <button
              className="rd-admin-button rd-admin-button--solid"
              name="choice"
              value="paid"
              data-confirm={`Approve ${student.full_name}?${student.payment_method === "cash" ? " The cash is recorded as received by you." : ""} An email will be sent.`}
            >
              Approve
            </button>
          </>
        )}
        {!paid && !rejected && (
          <>
            <input
              name="payment_note"
              maxLength={200}
              aria-label="Reason for rejecting"
              placeholder="Reason"
            />
            <button
              className="rd-admin-button"
              name="choice"
              value="rejected"
              data-confirm={`Reject ${student.full_name}? An email will be sent.`}
            >
              Reject
            </button>
          </>
        )}
        {(paid || rejected) && (
          <button className="rd-admin-button" name="choice" value="email">
            Email again
          </button>
        )}
        {paid && (
          <button
            className="rd-admin-button"
            name="choice"
            value="undo"
            data-confirm={`Undo the payment of ${student.full_name}?`}
          >
            Undo
          </button>
        )}
      </ActionForm>
      {!paid && (
        <ActionForm action={deleteRegistration}>
          {id}
          <button
            className="rd-admin-button"
            data-confirm={`Delete ${student.full_name}? They can register again after this.`}
          >
            Delete
          </button>
        </ActionForm>
      )}
    </>
  );
}

export default async function Students() {
  const { supabase } = await requireAdmin();
  const students = unwrap<Student[]>(
    await supabase
      .from("registrations")
      .select(
        "*, receiver:profiles!registrations_paid_by_fkey(full_name), payee:profiles!registrations_pay_to_fkey(full_name)",
      )
      .order("created_at", { ascending: false }),
  ).sort((a, b) => ORDER[a.payment_status] - ORDER[b.payment_status]);
  const { fee } = unwrap<{ fee: number }>(
    await supabase.from("settings").select("fee").single(),
  );

  // One number paying for several students is worth a second look.
  const uses = new Map<string, number>();
  for (const { bkash_number: number } of students) {
    if (number) uses.set(number, (uses.get(number) ?? 0) + 1);
  }

  return (
    <>
      <h1>Students</h1>
      <p>
        Find the sender number and amount in your bKash history, then approve or
        reject. Both send the student an email. Cash is marked on the Cash page
        by the person the student chose to pay.
      </p>
      <Table
        empty="Nobody has registered yet."
        head={["Student", "Contact", "Payment", "Status", "Actions"]}
        rows={students.map((student) => ({
          key: student.id,
          cells: [
            <>
              <strong>{student.full_name}</strong>
              <br />
              Section {student.section}, roll {student.roll}
              <br />
              Shirt {student.shirt_size}
              {student.nickname ? `, “${student.nickname}”` : ""}
            </>,
            <>
              {student.phone}
              <br />
              {student.email}
            </>,
            <>
              {student.payment_method === "cash"
                ? "Cash"
                : (student.bkash_number ?? "Not given")}
              {student.payment_method === "cash" && student.payee && (
                <>
                  <br />
                  To {student.payee.full_name}
                </>
              )}
              {student.payment_method === "cash" && student.receiver && (
                <>
                  <br />
                  Received by {student.receiver.full_name}
                </>
              )}
              {student.payment_ref && (
                <>
                  <br />
                  TrxID {student.payment_ref}
                </>
              )}
              {(uses.get(student.bkash_number ?? "") ?? 0) > 1 && (
                <>
                  <br />
                  <Tag>{`Used ${uses.get(student.bkash_number!)} times`}</Tag>
                </>
              )}
            </>,
            <>
              <Tag>
                {student.payment_method === "cash" &&
                student.payment_status === "unpaid"
                  ? "cash due"
                  : LABEL[student.payment_status]}
              </Tag>
              {student.paid_amount !== null && (
                <>
                  <br />
                  {taka(student.paid_amount)}
                </>
              )}
              {student.payment_note && (
                <>
                  <br />
                  {student.payment_note}
                </>
              )}
            </>,
            <Actions student={student} fee={fee} key="actions" />,
          ],
        }))}
      />
    </>
  );
}
