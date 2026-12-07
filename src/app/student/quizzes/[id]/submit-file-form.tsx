"use client";

import { useActionState } from "react";

import { TextField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/server/action-state";

/** US-42: nộp file bài làm (1 lần, trước hạn nộp). */
export function SubmitFileForm({
  action,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="grid max-w-md gap-3" aria-label="Nộp bài">
      <TextField type="file" name="file" label="File bài làm" />
      <FormMessage state={state} />
      <SubmitButton className="w-fit">Nộp bài</SubmitButton>
    </form>
  );
}
