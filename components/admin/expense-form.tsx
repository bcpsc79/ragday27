"use client";

import { addExpense } from "@/app/admin/actions";
import { MozButton, MozInputText, MozSelect } from "@/components/acorn/acorn";
import { IMAGE_ACCEPT, IMAGE_HINT } from "@/lib/images";
import { CATEGORIES } from "@/lib/money";
import { ActionForm } from "./action-form";

export function ExpenseForm({
  today,
  managers = [],
}: {
  today: string;
  managers?: { value: string; label: string }[];
}) {
  return (
    <ActionForm
      action={addExpense}
      reset
      className="rd-admin-form rd-admin-form--green"
    >
      {managers.length > 0 && (
        <MozSelect
          name="manager_id"
          label="Spent by"
          options={[{ value: "", label: "Me (admin)" }, ...managers]}
        />
      )}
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
      <MozInputText
        name="receipt"
        label="Receipt photo (optional)"
        description={`Leave empty if the shop gave no voucher. ${IMAGE_HINT}`}
        type="file"
        accept={IMAGE_ACCEPT}
      />
      <MozButton type="submit">Add expense</MozButton>
    </ActionForm>
  );
}
