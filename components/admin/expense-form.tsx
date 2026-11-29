"use client";

import { addExpense } from "@/app/admin/actions";
import { MozButton, MozInputText, MozSelect } from "@/components/acorn/acorn";
import { CATEGORIES } from "@/lib/money";
import { ActionForm } from "./action-form";

export function ExpenseForm({ today }: { today: string }) {
  return (
    <ActionForm
      action={addExpense}
      reset
      className="rd-admin-form rd-admin-form--green"
    >
      <MozInputText name="title" label="Spent on" maxLength={120} required />
      <MozSelect name="category" label="Category" options={CATEGORIES} />
      <MozInputText
        name="amount"
        label="Amount (taka)"
        type="number"
        min={1}
        step={1}
        required
      />
      <MozInputText
        name="spent_on"
        label="Date"
        type="date"
        defaultValue={today}
        required
      />
      {/* Receipt upload is not built yet. */}
      <MozInputText
        label="Receipt photo"
        description="Coming later."
        type="file"
        disabled
      />
      <MozButton type="submit">Add expense</MozButton>
    </ActionForm>
  );
}
