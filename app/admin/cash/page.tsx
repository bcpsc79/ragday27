import { receiveCash } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { Table, unwrap } from "@/components/admin/parts";
import { requireStaff } from "@/lib/auth";
import { day, taka } from "@/lib/money";

type Waiting = {
  id: string;
  full_name: string;
  section: string;
  roll: string;
  shirt_size: string;
};

type Received = {
  id: string;
  full_name: string;
  section: string;
  roll: string;
  paid_amount: number;
  paid_at: string;
};

export default async function Cash() {
  const { supabase, staff } = await requireStaff();
  const waiting = unwrap<Waiting[]>(await supabase.rpc("cash_waiting"));
  const { fee } = unwrap<{ fee: number }>(
    await supabase.from("settings").select("fee").single(),
  );
  const received = unwrap<Received[]>(
    await supabase
      .from("registrations")
      .select("id, full_name, section, roll, paid_amount, paid_at")
      .eq("payment_method", "cash")
      .eq("paid_by", staff.id)
      .order("paid_at", { ascending: false }),
  );

  return (
    <>
      <h1>Cash</h1>
      <p>
        These students chose to pay you. Press the button only after the money is
        in your hand. It counts as money you are holding, and the student gets an
        email.
      </p>

      <h2>Still to pay</h2>
      {/* One form for the whole list, so the answer stays after a row leaves. */}
      <ActionForm action={receiveCash} className="rd-admin-list">
        <Table
          empty="Nobody is waiting to pay cash."
          head={["Student", "Section", "Roll", "Shirt", "Actions"]}
          rows={waiting.map((student) => ({
            key: student.id,
            cells: [
              <strong key="name">{student.full_name}</strong>,
              student.section,
              student.roll,
              student.shirt_size,
              <button
                className="rd-admin-button rd-admin-button--solid"
                name="id"
                value={student.id}
                data-confirm={`Did ${student.full_name} give you ${taka(fee)}?`}
                key="receive"
              >
                Received {taka(fee)}
              </button>,
            ],
          }))}
        />
      </ActionForm>

      <h2>Received by you</h2>
      <Table
        empty="You haven’t received any cash yet."
        head={["Date", "Student", "Section", "Roll", "Amount"]}
        rows={received.map((row) => ({
          key: row.id,
          cells: [
            day(row.paid_at),
            row.full_name,
            row.section,
            row.roll,
            taka(row.paid_amount),
          ],
        }))}
      />
    </>
  );
}
