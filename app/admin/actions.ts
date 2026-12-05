"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { CATEGORIES } from "@/lib/money";
import {
  accountCreated,
  expenseVoided,
  moneyRecorded,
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

export async function addExpense(data: FormData): Promise<Result> {
  const { supabase, staff } = await requireStaff();
  const title = text(data, "title");
  const category = text(data, "category");
  const amount = whole(data, "amount");
  const spentOn = text(data, "spent_on");
  if (!title) return fail("Say what the money was spent on.");
  if (!CATEGORIES.includes(category)) return fail("Pick a category.");
  if (!(amount > 0)) return fail("Amount must be a whole number above 0.");
  if (!spentOn) return fail("Pick the date.");

  const photo = pickedFile(data, "receipt");
  if (!photo) return fail("Add a photo of the receipt.");
  const upload = await uploadImage(photo, "receipts");
  if ("error" in upload) return fail(upload.error);
  const receipt = upload.url;

  // The admin can record an expense for a manager who can't do it themselves.
  let owner = staff.id;
  const forManager = text(data, "manager_id");
  if (forManager && staff.role === "admin" && forManager !== staff.id) {
    const { data: manager, error } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", forManager)
      .eq("role", "manager")
      .maybeSingle();
    if (error) {
      await deleteImage(receipt, "receipts");
      return fail(error.message);
    }
    if (!manager) {
      await deleteImage(receipt, "receipts");
      return fail("Pick a manager from the list.");
    }
    owner = manager.id;
  }

  // An expense counts as soon as it is added.
  const saved = finish(
    await supabase
      .from("expenses")
      .insert({
        title,
        category,
        amount,
        spent_on: spentOn,
        receipt_url: receipt,
        manager_id: owner,
      })
      .select("id"),
    "Expense added.",
  );
  if (!saved.ok) await deleteImage(receipt, "receipts");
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
    .eq("role", "manager")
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

const STUDENT = "full_name, email, payment_status, payment_note";

export async function setPayment(data: FormData): Promise<Result> {
  const { supabase, staff } = await requireAdmin();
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
    return { ok: true, message: await paymentOutcome(student) };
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
  const mail = await paymentOutcome(result.data![0]);
  return { ok: true, message: `${saved.message} ${mail}` };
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
  const mail = await paymentOutcome({
    ...student,
    payment_status: "paid",
    payment_note: "",
  });
  return {
    ok: true,
    message: `Received from ${student.full_name}. ${mail}`,
  };
}

export async function deleteRegistration(data: FormData): Promise<Result> {
  const { supabase } = await requireAdmin();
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
  const number = text(data, "bkash_number").replace(/[\s-]/g, "");
  if (!/^01[3-9]\d{8}$/.test(number)) {
    return fail("The bKash number needs 11 digits, starting with 01.");
  }
  return finish(
    await supabase
      .from("settings")
      .update({
        fee,
        bkash_number: number,
        bkash_method: text(data, "bkash_method"),
      })
      .eq("id", 1)
      .select("id"),
    "Saved.",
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
  if (role !== "admin" && role !== "manager") return fail("Pick a role.");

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
