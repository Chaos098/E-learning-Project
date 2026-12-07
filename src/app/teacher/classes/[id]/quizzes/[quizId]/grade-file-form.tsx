"use client";

import { useActionState } from "react";

import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/server/action-state";

/** US-43: chấm bài nộp file (thang 10) kèm nhận xét. */
export function GradeFileForm({
  action,
  score,
  comment,
  label,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  score: number | null;
  comment: string | null;
  label: string;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-2">
      <label className="grid gap-1 text-xs font-semibold">
        Điểm {label}
        <Input name="score" inputMode="decimal" defaultValue={score ?? ""} className="w-20" />
      </label>
      <label className="grid gap-1 text-xs font-semibold">
        Nhận xét {label}
        <Input name="comment" defaultValue={comment ?? ""} className="w-56" />
      </label>
      <SubmitButton size="sm">Lưu điểm</SubmitButton>
      {state.message ? (
        <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-ok text-xs" : "text-er text-xs"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
