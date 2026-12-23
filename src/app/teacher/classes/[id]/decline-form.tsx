"use client";

import { useActionState } from "react";

import { TextAreaField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/server/action-state";

/** US-14: đề xuất không dạy lớp, lý do bắt buộc. */
export function DeclineForm({
  action,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="grid max-w-xl gap-3" aria-label="Đề xuất không dạy lớp">
      <TextAreaField
        name="reason"
        label="Lý do không dạy được lớp này"
        rows={3}
        defaultValue={state.values?.reason ?? ""}
        errors={state.fieldErrors?.reason}
      />
      <FormMessage state={state} />
      <SubmitButton className="w-fit" variant="outline">
        Gửi đề xuất
      </SubmitButton>
    </form>
  );
}
