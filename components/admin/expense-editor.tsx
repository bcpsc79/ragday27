"use client";

import { useState } from "react";
import { setVoucher, updateExpense } from "@/app/admin/actions";
import { IMAGE_ACCEPT, IMAGE_HINT } from "@/lib/images";
import { CATEGORIES } from "@/lib/money";
import { ActionForm } from "./action-form";

/** Lets the admin fix a saved expense, or add its voucher later. */
export function ExpenseEditor({
  expense,
}: {
  expense: {
    id: string;
    title: string;
    category: string;
    amount: number;
    spent_on: string;
    receipt_url: string | null;
  };
}) {
  const [open, setOpen] = useState<"edit" | "voucher" | null>(null);
  const close = () => setOpen(null);
  const cancel = (
    <button className="rd-admin-button" type="button" onClick={close}>
      Cancel
    </button>
  );

  if (open === "edit") {
    return (
      <ActionForm
        action={updateExpense}
        onDone={close}
        className="rd-admin-inline rd-expense-editor"
      >
        <input type="hidden" name="id" value={expense.id} />
        <label>
          Spent on
          <input
            name="title"
            maxLength={120}
            defaultValue={expense.title}
            required
          />
        </label>
        <label>
          Category
          <select name="category" defaultValue={expense.category}>
            {CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        <label>
          Amount (taka)
          <input
            name="amount"
            type="number"
            min={1}
            step={1}
            defaultValue={expense.amount}
            required
          />
        </label>
        <label>
          Date
          <input
            name="spent_on"
            type="date"
            defaultValue={expense.spent_on}
            required
          />
        </label>
        <button className="rd-admin-button rd-admin-button--solid">Save</button>
        {cancel}
      </ActionForm>
    );
  }

  if (open === "voucher") {
    return (
      <ActionForm
        action={setVoucher}
        onDone={close}
        className="rd-admin-inline rd-expense-editor"
      >
        <input type="hidden" name="id" value={expense.id} />
        <label>
          Voucher photo
          <input name="receipt" type="file" accept={IMAGE_ACCEPT} required />
          <small>{IMAGE_HINT} Everyone can see it.</small>
        </label>
        <button className="rd-admin-button rd-admin-button--solid">
          Save voucher
        </button>
        {expense.receipt_url && (
          <button
            className="rd-admin-button"
            name="remove"
            value="yes"
            formNoValidate
            data-confirm={`Remove the voucher from “${expense.title}”?`}
          >
            Remove voucher
          </button>
        )}
        {cancel}
      </ActionForm>
    );
  }

  return (
    <div className="rd-expense-buttons">
      <button
        className="rd-admin-button"
        type="button"
        onClick={() => setOpen("edit")}
      >
        Edit
      </button>
      <button
        className="rd-admin-button"
        type="button"
        onClick={() => setOpen("voucher")}
      >
        {expense.receipt_url ? "Change voucher" : "Add voucher"}
      </button>
    </div>
  );
}
