"use client";

import { useActionState } from "react";

import { TextAreaField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/server/action-state";

/** US-50: giảng viên báo sai sót của quiz đã khoá cho Admin. */
export function IssueForm({
  action,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="grid max-w-xl gap-3" aria-label="Báo sai sót quiz">
      <TextAreaField
        name="content"
        label="Mô tả sai sót (câu nào, sai ở đâu, đáp án đúng là gì)"
        rows={3}
        defaultValue={state.values?.content ?? ""}
        errors={state.fieldErrors?.content}
      />
      <FormMessage state={state} />
      <SubmitButton className="w-fit" variant="outline">
        Gửi báo sai sót
      </SubmitButton>
    </form>
  );
}
