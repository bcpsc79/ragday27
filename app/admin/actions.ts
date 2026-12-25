"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireSeniorOrAdmin, requireStaff } from "@/lib/auth";
import { CATEGORIES } from "@/lib/money";
import {
  accountCreated,
  expenseVoided,
  moneyRecorded,
  type OrderSummary,
  paymentOutcome,
} from "@/lib/notify";
import { deleteImage, pickedFile, uploadImage } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";

export type Result = { ok: boolean; message: string };

const fail = (message: string): Result => ({ ok: false, message });

const text = (data: FormData, key: string) =>
  String(data.get(key) ?? "").trim();

/** Whole number, or NaN for anything else. */
const whole = (data: FormData, key: string) => {
  const value = text(data, key);
  return /^-?\d+$/.test(value) ? Number(value) : NaN;
};

// Row level security filters silently, so an empty result means nothing changed.
function finish(
  result: { data: unknown[] | null; error: { message: string } | null },
  message: string,
): Result {
  if (result.error) return fail(result.error.message);
  if (!result.data?.length) return fail("Nothing changed. Reload the page.");
  revalidatePath("/admin", "layout");
  return { ok: true, message };
}

/** The fields an expense has when it is added and when it is edited. */
function expenseFields(data: FormData) {
  const title = text(data, "title");
  const category = text(data, "category");
  const amount = whole(data, "amount");
  const spent_on = text(data, "spent_on");
  if (!title) return { error: "Say what the money was spent on." };
  if (!CATEGORIES.includes(category)) return { error: "Pick a category." };
  if (!(amount > 0)) return { error: "Amount must be a whole number above 0." };
  if (!spent_on) return { error: "Pick the date." };
  return { fields: { title, category, amount, spent_on } };
}

export async function addExpense(data: FormData): Promise<Result> {
  const { supabase, staff } = await requireStaff();
  const { fields, error: problem } = expenseFields(data);
  if (!fields) return fail(problem);

  const photo = pickedFile(data, "receipt");
  let receipt: string | null = null;
  if (photo) {
    const upload = await uploadImage(photo, "receipts");
    if ("error" in upload) return fail(upload.error);
    receipt = upload.url;
  }
  const discardReceipt = async () => {
    if (receipt) await deleteImage(receipt, "receipts");
  };

  // The admin can record an expense for a manager who can't do it themselves.
  let owner = staff.id;
  const forManager = text(data, "manager_id");
  if (forManager && staff.role === "admin" && forManager !== staff.id) {
    const { data: manager, error } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", forManager)
      .in("role", ["manager", "senior_manager"])
      .maybeSingle();
    if (error) {
      await discardReceipt();
      return fail(error.message);
    }
    if (!manager) {
      await discardReceipt();
      return fail("Pick a manager from the list.");
    }
    owner = manager.id;
  }

  // An expense counts as soon as it is added.
  const saved = finish(
    await supabase
      .from("expenses")
      .insert({
        ...fields,
        receipt_url: receipt,
        manager_id: owner,
      })
      .select("id"),
    "Expense added.",
  );
  if (!saved.ok) await discardReceipt();
  return saved;
}

/** The admin fixes a saved expense. A voided one stays as it is. */
export async function updateExpense(data: FormData): Promise<Result> {
  const { supabase } = await requireAdmin();
  const { fields, error: problem } = expenseFields(data);
  if (!fields) return fail(problem);
  return finish(
    await supabase
      .from("expenses")
      .update(fields)
      .eq("id", text(data, "id"))
      .is("voided_at", null)
      .select("id"),
    "Saved.",
  );
}

/** The admin adds, changes or removes the voucher photo of a saved expense. */
export async function setVoucher(data: FormData): Promise<Result> {
  const { supabase } = await requireAdmin();
  const id = text(data, "id");
  const remove = text(data, "remove") === "yes";
  const photo = remove ? null : pickedFile(data, "receipt");
  if (!remove && !photo) return fail("Pick a photo.");

  const { data: before, error } = await supabase
    .from("expenses")
    .select("receipt_url")
    .eq("id", id)
    .is("voided_at", null)
    .maybeSingle();
  if (error) return fail(error.message);
  if (!before) return fail("Nothing changed. Reload the page.");

  let receipt: string | null = null;
  if (photo) {
    const upload = await uploadImage(photo, "receipts");
    if ("error" in upload) return fail(upload.error);
    receipt = upload.url;
  }
  const saved = finish(
    await supabase
      .from("expenses")
      .update({ receipt_url: receipt })
      .eq("id", id)
      .is("voided_at", null)
      .select("id"),
    remove ? "Voucher removed." : "Voucher saved.",
  );
  if (!saved.ok) {
    await deleteImage(receipt, "receipts");
    return saved;
  }
  // The old photo goes too, unless another expense still shows it.
  if (before.receipt_url) {
    const { count, error: unsure } = await supabase
      .from("expenses")
      .select("id", { count: "exact", head: true })
      .eq("receipt_url", before.receipt_url);
    if (!unsure && count === 0) await deleteImage(before.receipt_url, "receipts");
  }
  return saved;
}

/**
 * A mistake is voided, never deleted. It stays on the public list with the
 * reason, and stops counting.
 */
export async function voidExpense(data: FormData): Promise<Result> {
  const { supabase } = await requireAdmin();
  const reason = text(data, "reason");
  if (!reason) return fail("Say why it is being voided.");
  const result = await supabase
    .from("expenses")
    .update({ void_reason: reason.slice(0, 200) })
    .eq("id", text(data, "id"))
    .is("voided_at", null)
    .select("manager_id, title, amount, void_reason");
  const saved = finish(result, "Voided.");
  if (saved.ok) expenseVoided(result.data![0]);
  return saved;
}

/** Everyone on the team sets their own picture. */
export async function setAvatar(data: FormData): Promise<Result> {
  const { supabase, staff } = await requireStaff();
  const photo = pickedFile(data, "photo");
  if (!photo) return fail("Pick a photo.");
  const upload = await uploadImage(photo, "avatars");
  if ("error" in upload) return fail(upload.error);
  const saved = finish(
    await supabase
      .from("profiles")
      .update({ avatar_url: upload.url })
      .eq("id", staff.id)
      .select("id"),
    "Photo saved.",
  );
  // The old picture goes once the new one is saved, otherwise the new one goes.
  await deleteImage(saved.ok ? staff.avatar_url : upload.url, "avatars");
  return saved;
}

export async function giveMoney(data: FormData): Promise<Result> {
  const { supabase } = await requireAdmin();
  const managerId = text(data, "manager_id");
  const amount = whole(data, "amount");
  const note = text(data, "note");
  if (!managerId) return fail("Pick a manager.");
  if (!amount) return fail("Enter a whole amount. Use minus for money back.");
  if (!note) return fail("Add a note, such as how it was handed over.");
  const entry = {
    manager_id: managerId,
    amount,
    note,
    kind: "handover" as const,
  };
  const saved = finish(
    await supabase.from("allocations").insert(entry).select("id"),
    "Recorded. It counts once the manager confirms.",
  );
  if (saved.ok) moneyRecorded(entry);
  return saved;
}

/**
 * The admin counts a manager's cash by hand and types what is really there.
 * The gap is saved as a correction with the reason, and shown publicly.
 */
export async function setCash(data: FormData): Promise<Result> {
  const { supabase } = await requireAdmin();
  const managerId = text(data, "manager_id");
  const counted = whole(data, "counted");
  const reason = text(data, "note");
  if (!managerId) return fail("Pick a manager.");
  if (!(counted >= 0)) return fail("Enter the cash counted, 0 or more.");
  if (!reason) return fail("Say why the balance was off.");
  const { data: row, error } = await supabase
    .from("manager_balances")
    .select("balance")
    .eq("id", managerId)
    .in("role", ["manager", "senior_manager"])
    .maybeSingle();
  if (error) return fail(error.message);
  if (!row) return fail("Pick a manager from the list.");
  const difference = counted - Number(row.balance);
  if (difference === 0) return fail("That already matches the balance.");
  const entry = {
    manager_id: managerId,
    amount: difference,
    note: `Cash count: ${reason}`.slice(0, 200),
    kind: "correction" as const,
  };
  const saved = finish(
    await supabase.from("allocations").insert(entry).select("id"),
    `Balance set to ${counted}.`,
  );
  if (saved.ok) moneyRecorded(entry);
  return saved;
}

/** Admin records cash handed between two managers. Both sides auto-confirm. */
export async function transferMoney(data: FormData): Promise<Result> {
  const { supabase } = await requireAdmin();
  const from_id = text(data, "from_id");
  const to_id = text(data, "to_id");
  const amount = whole(data, "amount");
  const note = text(data, "note");
  if (!from_id) return fail("Pick the source manager.");
  if (!to_id) return fail("Pick the destination manager.");
  if (from_id === to_id) return fail("Cannot transfer to the same person.");
  if (!amount || amount <= 0) return fail("Enter a positive amount.");
  if (!note) return fail("Add a note.");
  const { data: result, error } = await supabase.rpc("transfer_money", {
    from_id,
    to_id,
    amount,
    note,
  });
  if (error) return fail(error.message);
  if (!(result as { ok: boolean })?.ok)
    return fail((result as { reason?: string })?.reason ?? "Transfer failed.");
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Transfer recorded." };
}

/** Only a hand over that nobody has confirmed yet can be removed. */
export async function deleteAllocation(data: FormData): Promise<Result> {
  const { supabase } = await requireAdmin();
  return finish(
    await supabase
      .from("allocations")
      .delete()
      .eq("id", text(data, "id"))
      .is("confirmed_at", null)
      .select("id"),
    "Deleted.",
  );
}

/** A team member says they really got (or handed back) this money. */
export async function confirmTransfer(data: FormData): Promise<Result> {
  const { supabase } = await requireStaff();
  return finish(
    await supabase.rpc("confirm_transfer", { transfer: text(data, "id") }),
    "Confirmed.",
  );
}

const STUDENT = "id, full_name, email, payment_status, payment_note, total_due";

/** The order to list in a student's email. Old registrations have none. */
async function orderOf(
  supabase: Awaited<ReturnType<typeof requireStaff>>["supabase"],
  registration: string,
) {
  const { data } = await supabase.rpc("registration_order", { registration });
  return (data ?? null) as OrderSummary | null;
}

export async function setPayment(data: FormData): Promise<Result> {
  const { supabase, staff } = await requireSeniorOrAdmin();
  const id = text(data, "id");
  const choice = text(data, "choice");
  const amount = whole(data, "amount");
  const note = text(data, "payment_note");
  const cleared = { paid_amount: null, paid_at: null, paid_by: null };
  let change;

  if (choice === "email") {
    const { data: student, error } = await supabase
      .from("registrations")
      .select(STUDENT)
      .eq("id", id)
      .in("payment_status", ["paid", "rejected"])
      .maybeSingle();
    if (error) return fail(error.message);
    if (!student) return fail("Nothing to send. Reload the page.");
    const { message, sent } = await paymentOutcome(
      student,
      await orderOf(supabase, student.id),
    );
    if (sent) {
      await supabase
        .from("registrations")
        .update({ payment_email_sent_at: new Date().toISOString() })
        .eq("id", id);
    }
    return { ok: true, message };
  }

  if (choice === "paid") {
    if (!(amount > 0)) return fail("Enter the amount received.");
    change = {
      payment_status: "paid",
      payment_note: "",
      paid_amount: amount,
      paid_at: new Date().toISOString(),
      paid_by: staff.id,
    };
  } else if (choice === "rejected") {
    change = { ...cleared, payment_status: "rejected", payment_note: note };
  } else if (choice === "undo") {
    const found = await supabase
      .from("registrations")
      .select("bkash_number")
      .eq("id", id)
      .maybeSingle();
    if (found.error) return fail(found.error.message);
    change = {
      ...cleared,
      payment_status: found.data?.bkash_number ? "submitted" : "unpaid",
      payment_note: "",
    };
  } else {
    return fail("Unknown choice.");
  }

  // The status filter stops a stale page from emailing a student twice.
  const query = supabase.from("registrations").update(change).eq("id", id);
  const result = await (
    choice === "undo" ? query : query.neq("payment_status", choice)
  ).select(STUDENT);
  const saved = finish(
    result,
    choice === "paid"
      ? "Approved."
      : choice === "rejected"
        ? "Rejected."
        : "Undone.",
  );
  if (!saved.ok || choice === "undo") return saved;
  const student = result.data![0] as unknown as {
    id: string;
    full_name: string;
    email: string;
    payment_status: string;
    payment_note: string;
    total_due: number | null;
  };
  const { message: mail, sent } = await paymentOutcome(
    student,
    await orderOf(supabase, student.id),
  );
  if (sent) {
    await supabase
      .from("registrations")
      .update({ payment_email_sent_at: new Date().toISOString() })
      .eq("id", id);
  }
  // A different amount is allowed (manual bKash), but the admin should know.
  const differs =
    choice === "paid" &&
    student.total_due !== null &&
    student.total_due !== amount
      ? ` You entered ${amount}, but this student owes ${student.total_due}.`
      : "";
  return { ok: true, message: `${saved.message}${differs} ${mail}` };
}

/** Anyone on the team confirms cash a student handed to them. */
export async function receiveCash(data: FormData): Promise<Result> {
  const { supabase } = await requireStaff();
  const { data: students, error } = await supabase.rpc("receive_cash", {
    registration: text(data, "id"),
  });
  if (error) return fail(error.message);
  const student = students?.[0];
  if (!student) return fail("Nothing changed. Reload the page.");
  revalidatePath("/admin", "layout");
  const { message: mail, sent } = await paymentOutcome(
    { ...student, payment_status: "paid", payment_note: "" },
    await orderOf(supabase, student.id),
  );
  if (sent) {
    await supabase
      .from("registrations")
      .update({ payment_email_sent_at: new Date().toISOString() })
      .eq("id", student.id);
  }
  return {
    ok: true,
    message: `Received from ${student.full_name}. ${mail}`,
  };
}

/** Admin overrides sizes on existing order items and/or the white shirt size. */
export async function updateOrderSizes(data: FormData): Promise<Result> {
  const { supabase } = await requireAdmin();
  const id = text(data, "id");

  let items: { itemId: string; size: string }[];
  try {
    items = JSON.parse(text(data, "items") || "[]");
  } catch {
    return fail("Bad data.");
  }

  for (const { itemId, size } of items) {
    const { error } = await supabase
      .from("order_items")
      .update({ size: size || null })
      .eq("id", itemId)
      .eq("registration_id", id);
    if (error) return fail(error.message);
  }

  const whiteShirtSize = text(data, "white_shirt_size");
  if (whiteShirtSize) {
    const { error } = await supabase
      .from("registrations")
      .update({ white_shirt_size: whiteShirtSize })
      .eq("id", id);
    if (error) return fail(error.message);
  }

  revalidatePath("/admin", "layout");
  return { ok: true, message: "Saved." };
}

export async function deleteRegistration(data: FormData): Promise<Result> {
  const { supabase } = await requireSeniorOrAdmin();
  return finish(
    await supabase
      .from("registrations")
      .delete()
      .eq("id", text(data, "id"))
      .select("id"),
    "Deleted.",
  );
}

export async function saveSettings(data: FormData): Promise<Result> {
  const { supabase } = await requireAdmin();
  const fee = whole(data, "fee");
  if (!(fee >= 1)) return fail("Fee must be a whole number above 0.");
  const students = whole(data, "students");
  if (!(students >= 1 && students <= 10000)) {
    return fail("Enter how many students share the costs.");
  }
  const whiteShirt = whole(data, "white_shirt_price");
  if (!(whiteShirt >= 0)) return fail("Enter the white shirt price.");
  const number = text(data, "bkash_number").replace(/[\s-]/g, "");
  if (!/^01[3-9]\d{8}$/.test(number)) {
    return fail("The bKash number needs 11 digits, starting with 01.");
  }
  return finish(
    await supabase
      .from("settings")
      .update({
        fee,
        white_shirt_price: whiteShirt,
        students,
        bkash_number: number,
        bkash_method: text(data, "bkash_method"),
      })
      .eq("id", 1)
      .select("id"),
    "Saved.",
  );
}

/** Price and on/off for one product. Names and styles are changed in the database. */
export async function saveProduct(data: FormData): Promise<Result> {
  const { supabase } = await requireAdmin();
  const price = whole(data, "price");
  if (!(price >= 0 && price <= 100000)) return fail("Enter a price in taka.");
  const name = text(data, "name");
  if (!name || name.length > 60) return fail("Give the item a name.");
  const id = text(data, "id");

  // A new picture replaces the old one. The old file goes once the new one is saved.
  const photo = pickedFile(data, "image");
  let image: string | undefined;
  let previous: string | null = null;
  if (photo) {
    const upload = await uploadImage(photo, "products");
    if ("error" in upload) return fail(upload.error);
    image = upload.url;
    const { data: row } = await supabase
      .from("products")
      .select("image_url")
      .eq("id", id)
      .maybeSingle();
    previous = row?.image_url ?? null;
  }

  const saved = finish(
    await supabase
      .from("products")
      .update({
        name,
        price,
        active: data.get("active") === "on",
        ...(image ? { image_url: image } : {}),
      })
      .eq("id", id)
      .select("id"),
    "Saved.",
  );
  if (image) await deleteImage(saved.ok ? previous : image, "products");
  return saved;
}

/** One cost in the "What your fee pays for" table. An empty id adds a new one. */
export async function saveFeeItem(data: FormData): Promise<Result> {
  const { supabase } = await requireAdmin();
  const id = text(data, "id");
  const name = text(data, "name");
  const cost = whole(data, "cost");
  if (!name || name.length > 80) return fail("Give the cost a name.");
  if (!(cost >= 0 && cost <= 10000000)) return fail("Enter the cost in taka.");
  if (!id) {
    const { data: last } = await supabase
      .from("fee_items")
      .select("sort")
      .order("sort", { ascending: false })
      .limit(1);
    return finish(
      await supabase
        .from("fee_items")
        .insert({ name, cost, sort: (last?.[0]?.sort ?? 0) + 1 })
        .select("id"),
      "Added.",
    );
  }
  return finish(
    await supabase
      .from("fee_items")
      .update({ name, cost })
      .eq("id", id)
      .select("id"),
    "Saved.",
  );
}

export async function deleteFeeItem(data: FormData): Promise<Result> {
  const { supabase } = await requireAdmin();
  return finish(
    await supabase
      .from("fee_items")
      .delete()
      .eq("id", text(data, "id"))
      .select("id"),
    "Removed.",
  );
}

export async function createStaff(data: FormData): Promise<Result> {
  await requireAdmin();
  const fullName = text(data, "full_name");
  const email = text(data, "email");
  const password = String(data.get("password") ?? "");
  const role = text(data, "role");
  if (!fullName) return fail("Enter a name.");
  if (!email) return fail("Enter an email.");
  if (password.length < 8) return fail("Password needs 8 characters or more.");
  if (role !== "admin" && role !== "senior_manager" && role !== "manager") return fail("Pick a role.");

  const admin = createAdminClient();
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (created.error) return fail(created.error.message);

  const { error } = await admin
    .from("profiles")
    .insert({ id: created.data.user.id, full_name: fullName, role });
  if (error) {
    await admin.auth.admin.deleteUser(created.data.user.id);
    return fail(error.message);
  }
  revalidatePath("/admin", "layout");
  accountCreated({ full_name: fullName, email, role });
  return {
    ok: true,
    message: `Account made. Give ${email} and the password to ${fullName}.`,
  };
}

export async function changeRole(data: FormData): Promise<Result> {
  const { staff } = await requireAdmin();
  const id = text(data, "id");
  if (id === staff.id) return fail("You can't change your own role.");
  const role = text(data, "role");
  if (role !== "admin" && role !== "senior_manager" && role !== "manager")
    return fail("Pick a role.");
  return finish(
    await createAdminClient()
      .from("profiles")
      .update({ role })
      .eq("id", id)
      .select("id"),
    "Role updated.",
  );
}

export async function setStaffActive(data: FormData): Promise<Result> {
  const { staff } = await requireAdmin();
  const id = text(data, "id");
  if (id === staff.id) return fail("You can’t switch off your own account.");
  const active = text(data, "active") === "yes";
  return finish(
    await createAdminClient()
      .from("profiles")
      .update({ active })
      .eq("id", id)
      .select("id"),
    active ? "Account on." : "Account off.",
  );
}

export async function resetPassword(data: FormData): Promise<Result> {
  await requireAdmin();
  const password = String(data.get("password") ?? "");
  if (password.length < 8) return fail("Password needs 8 characters or more.");
  const { error } = await createAdminClient().auth.admin.updateUserById(
    text(data, "id"),
    { password },
  );
  if (error) return fail(error.message);
  return { ok: true, message: "Password changed." };
}

/** Resends approval/rejection emails to paid/rejected students who never got one. */
export async function retryEmails(): Promise<Result> {
  const { supabase } = await requireAdmin();
  const { data: students, error } = await supabase
    .from("registrations")
    .select(STUDENT)
    .in("payment_status", ["paid", "rejected"])
    .is("payment_email_sent_at", null)
    .order("paid_at", { ascending: true })
    .limit(50);
  if (error) return fail(error.message);
  if (!students?.length) return { ok: true, message: "All caught up — no failed emails." };

  let sent = 0;
  let failed = 0;
  for (const student of students as typeof students) {
    const { message, sent: ok } = await paymentOutcome(
      student,
      await orderOf(supabase, student.id),
    );
    if (ok) {
      await supabase
        .from("registrations")
        .update({ payment_email_sent_at: new Date().toISOString() })
        .eq("id", student.id);
      sent++;
    } else {
      failed++;
      if (message.includes("limit")) break;
    }
  }

  revalidatePath("/admin", "layout");
  if (failed && !sent) return fail(`Still hitting the sending limit. Wait and try again.`);
  return {
    ok: true,
    message: `Sent ${sent} email${sent !== 1 ? "s" : ""}.${failed ? ` ${failed} still failing — wait and retry.` : ""}`,
  };
}

export async function changeMyPassword(_: unknown, data: FormData): Promise<Result> {
  const { staff } = await requireStaff();
  const password = String(data.get("password") ?? "");
  if (password.length < 8) return fail("Password needs 8 characters or more.");
  const { error } = await createAdminClient().auth.admin.updateUserById(
    staff.id,
    { password },
  );
  if (error) return fail(error.message);
  return { ok: true, message: "Password changed." };
}

export async function editStudent(data: FormData): Promise<Result> {
  const { supabase } = await requireAdmin();
  const id = text(data, "id");
  const fullName = text(data, "full_name");
  const roll = text(data, "roll");
  const section = text(data, "section");
  const studentId = text(data, "student_id");
  if (!fullName) return fail("Name cannot be empty.");
  if (!roll) return fail("Roll cannot be empty.");
  if (!section) return fail("Section cannot be empty.");
  return finish(
    await supabase
      .from("registrations")
      .update({
        full_name: fullName,
        roll,
        section,
        student_id: studentId || null,
      })
      .eq("id", id)
      .select("id"),
    "Saved.",
  );
}
