"use client";

import { useActionState } from "react";

import { FileField } from "@/components/file-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/server/action-state";

/** US-42: nộp file bài làm (1 lần, trước hạn nộp). */
export function SubmitFileForm({
  action,
  maxMb,
}: {
  maxMb: number;
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="grid max-w-md gap-3" aria-label="Nộp bài">
      <FileField name="file" label="File bài làm" maxMb={maxMb} />
      <FormMessage state={state} />
      <SubmitButton className="w-fit">Nộp bài</SubmitButton>
    </form>
  );
}
