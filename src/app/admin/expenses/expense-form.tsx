"use client";

import { useActionState } from "react";

import { FormMessage } from "@/components/form-message";
import { TextField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/server/action-state";

/** US-59: ghi một khoản chi khác ngoài lương. */
export function ExpenseForm({
  action,
  categories,
  today,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  categories: string[];
  today: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const values = state.ok ? {} : (state.values ?? {});
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="grid gap-3" noValidate key={state.ok ? state.message : "form"}>
      <TextField
        name="expenseDate"
        label="Ngày chi"
        type="date"
        required
        defaultValue={values.expenseDate ?? today}
        errors={errors.expenseDate}
      />
      <TextField
        name="category"
        label="Loại chi"
        required
        list="expense-categories"
        defaultValue={values.category ?? ""}
        errors={errors.category}
        hint="Chọn gợi ý hoặc gõ loại khác."
      />
      <datalist id="expense-categories">
        {categories.map((category) => (
          <option key={category} value={category} />
        ))}
      </datalist>
      <TextField
        name="amount"
        label="Số tiền (đồng)"
        inputMode="numeric"
        required
        defaultValue={values.amount ?? ""}
        errors={errors.amount}
      />
      <TextField name="note" label="Ghi chú" defaultValue={values.note ?? ""} errors={errors.note} />
      <FormMessage state={state} />
      <SubmitButton className="w-fit">Ghi khoản chi</SubmitButton>
    </form>
  );
}
