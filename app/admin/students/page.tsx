import { deleteRegistration, editStudent, setPayment } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { OrderEditor } from "@/components/admin/order-editor";
import { StudentEditor } from "@/components/admin/student-editor";
import { LoadMore } from "@/components/admin/load-more";
import { Table, Tag, unwrap } from "@/components/admin/parts";
import { StudentSearch } from "@/components/admin/student-search";
import { requireStaff } from "@/lib/auth";
import { taka } from "@/lib/money";
import { keyOf, standing, toRoster, type RosterPayload } from "@/lib/supply";

type Student = {
  id: string;
  full_name: string;
  section: string;
  student_id: string | null;
  gender: "boy" | "girl" | null;
  white_shirt_size: string | null;
  fee_due: number | null;
  white_shirt_price: number | null;
  total_due: number | null;
  items: {
    id: string;
    product_id: string;
    style: string | null;
    size: string | null;
    qty: number;
    unit_price: number;
    product: { name: string; sort: number; sized: boolean } | null;
  }[];
  legacy: boolean;
  roll: string;
  phone: string;
  email: string;
  shirt_size: string | null;
  payment_method: "bkash" | "cash";
  receiver: { full_name: string } | null;
  payee: { full_name: string } | null;
  bkash_number: string | null;
  payment_ref: string | null;
  payment_status: "unpaid" | "submitted" | "paid" | "rejected";
  payment_note: string;
  paid_amount: number | null;
};

const PAGE = 30;
const MAX = 600;

// What each filter shows. Nothing is listed that was not asked for.
const STATUS_FILTER: Record<string, string[] | undefined> = {
  paid: ["paid"],
  rejected: ["rejected"],
  all: undefined,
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
function Actions({
  student,
  fee,
  isAdmin,
}: {
  student: Student;
  fee: number;
  isAdmin: boolean;
}) {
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
              defaultValue={student.total_due ?? (fee || undefined)}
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
      {isAdmin && (
        <OrderEditor
          registrationId={student.id}
          lines={student.items
            .filter((item) => item.product?.sized)
            .map((item) => ({
              id: item.id,
              name: item.product?.name ?? item.product_id,
              size: item.size,
            }))}
          whiteShirtSize={student.white_shirt_size}
        />
      )}
      {isAdmin && (
        <StudentEditor
          student={{
            id: student.id,
            full_name: student.full_name,
            roll: student.roll,
            section: student.section,
            student_id: student.student_id,
          }}
          action={editStudent}
        />
      )}
    </>
  );
}

export default async function Students({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; limit?: string }>;
}) {
  const { supabase, staff } = await requireStaff();
  const isAdmin = staff.role === "admin";
  const canSeeAll = staff.role === "admin" || staff.role === "senior_manager";
  const params = await searchParams;

  let q = "";
  let limit = PAGE;
  let status = "";
  if (canSeeAll) {
    // Characters that mean something in a filter are dropped from the search.
    q = (params.q ?? "").replace(/[%,()*_\\]/g, " ").trim().slice(0, 60);
    limit = Math.min(Math.max(Number(params.limit) || PAGE, PAGE), MAX);
    status = params.status ?? (q ? "all" : "");
  }

  let query = supabase
    .from("registrations")
    .select(
      "*, receiver:profiles!registrations_paid_by_fkey(full_name), payee:profiles!registrations_pay_to_fkey(full_name), items:order_items(id, product_id, style, size, qty, unit_price, product:products(name, sort, sized))",
      { count: "exact" },
    );

  if (!canSeeAll) {
    // Regular managers see pending bKash payments and recently-approved ones (for undo).
    query = query.eq("payment_method", "bkash").in("payment_status", ["submitted", "paid"]);
  } else {
    if (q) {
      const like = `*${q}*`;
      query = query.or(
        [
          `full_name.ilike.${like}`,
          `roll.eq.${q}`,
          // ID numbers carry leading zeros, so 1541 finds 001541.
          `student_id.ilike.${like}`,
          `phone.ilike.${like}`,
          `email.ilike.${like}`,
        ].join(","),
      );
    }
    const wanted = status in STATUS_FILTER ? STATUS_FILTER[status] : ["submitted", "unpaid"];
    if (wanted) query = query.in("payment_status", wanted);
  }

  // One more than the page, to know whether there is anything left.
  const found = await query
    .order("created_at", { ascending: false })
    .range(0, limit);
  const rows = unwrap<Student[]>(found);
  const more = rows.length > limit;
  const students = rows
    .slice(0, limit)
    .sort((a, b) => ORDER[a.payment_status] - ORDER[b.payment_status]);
  const total = found.count ?? students.length;
  const { fee } = unwrap<{ fee: number }>(
    await supabase.from("settings").select("fee").single(),
  );

  // What has been handed out — only needed when all students are visible.
  const handed = new Map<string, { given: number; total: number; complete: boolean }>();
  if (canSeeAll) {
    const { students: desk, supplied } = toRoster(
      unwrap<RosterPayload>(await supabase.rpc("supply_roster")),
    );
    for (const row of desk) {
      const { complete } = standing(row, supplied);
      const given = row.items.filter((line) => supplied[keyOf(row.id, line.item)]).length;
      handed.set(row.id, { given, total: row.items.length, complete });
    }
  }

  // One number paying for several students is worth a second look.
  const numbers = [
    ...new Set(students.flatMap((s) => (s.bkash_number ? [s.bkash_number] : []))),
  ];
  const uses = new Map<string, number>();
  if (numbers.length) {
    const shared = unwrap<{ bkash_number: string }[]>(
      await supabase
        .from("registrations")
        .select("bkash_number")
        .in("bkash_number", numbers),
    );
    for (const { bkash_number: number } of shared) {
      uses.set(number, (uses.get(number) ?? 0) + 1);
    }
  }

  return (
    <>
      <h1>{canSeeAll ? "Students" : "bKash approvals"}</h1>
      <p>
        {canSeeAll
          ? "Find the sender number and amount in your bKash history, then approve or reject. Both send the student an email. Cash is marked on the Cash page by the person the student chose to pay."
          : "Find the sender number and amount in your bKash history, then approve or reject. Both send the student an email."}
      </p>
      {canSeeAll && <StudentSearch />}
      <p role="status">
        {students.length === 0
          ? "Nothing pending."
          : `Showing ${students.length}${canSeeAll ? ` of ${total}` : ""}.`}
      </p>
      <Table
        empty={canSeeAll && q ? "Nobody matches that search." : "Nothing pending."}
        head={["Student", "Contact", "Payment", "Status", "Actions"]}
        rows={students.map((student) => ({
          key: student.id,
          cells: [
            <>
              <strong>{student.full_name}</strong>
              <br />
              Section {student.section}, roll {student.roll}
              {student.student_id && <>, ID {student.student_id}</>}
              <br />
              {student.gender && (
                <>
                  {student.gender === "girl" ? "Girl" : "Boy"}
                </>
              )}
              {student.white_shirt_size && (
                <>
                  <br />
                  White shirt {student.white_shirt_size}
                </>
              )}
              {student.items
                .toSorted(
                  (a, b) => (a.product?.sort ?? 0) - (b.product?.sort ?? 0),
                )
                .map((item) => (
                  <span key={item.product_id}>
                    <br />
                    {[
                      item.product?.name ?? item.product_id,
                      item.style,
                      item.size,
                    ]
                      .filter(Boolean)
                      .join(", ")}{" "}
                    x {item.qty}
                  </span>
                ))}
              {student.legacy && (
                <>
                  <br />
                  {"Old registration, shirt "}
                  {student.shirt_size}
                </>
              )}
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
              {(() => {
                const out = handed.get(student.id);
                if (!out || out.given === 0) return null;
                return (
                  <>
                    <br />
                    <Tag>
                      {out.complete
                        ? "supplied"
                        : `supplied ${out.given}/${out.total}`}
                    </Tag>
                  </>
                );
              })()}
              {student.total_due !== null && (
                <>
                  <br />
                  Due {taka(student.total_due)}
                </>
              )}
              {student.paid_amount !== null && (
                <>
                  <br />
                  Paid {taka(student.paid_amount)}
                  {student.total_due !== null &&
                    student.paid_amount !== student.total_due && (
                      <>
                        <br />
                        <Tag>amount differs</Tag>
                      </>
                    )}
                </>
              )}
              {student.payment_note && (
                <>
                  <br />
                  {student.payment_note}
                </>
              )}
            </>,
            <Actions student={student} fee={fee} isAdmin={isAdmin} key="actions" />,
          ],
        }))}
      />
      {more && <LoadMore next={limit + PAGE} />}
    </>
  );
}
