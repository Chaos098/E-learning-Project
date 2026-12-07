"use client";

import { useActionState } from "react";

import { TextField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/server/action-state";

/** Q-83, Q-95 (a): thêm mức lương theo giờ chung có ngày hiệu lực. */
export function SalaryConfigForm({
  action,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [state, formAction] = useActionState(action, {});
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="grid gap-3" aria-label="Mức lương theo giờ">
      <TextField type="date" name="effectiveFrom" label="Hiệu lực từ ngày" errors={errors.effectiveFrom} />
      <TextField
        name="hourlyRate"
        label="Lương theo giờ (đồng)"
        inputMode="numeric"
        errors={errors.hourlyRate}
      />
      <FormMessage state={state} />
      <SubmitButton className="w-fit">Thêm mức lương</SubmitButton>
    </form>
  );
}
