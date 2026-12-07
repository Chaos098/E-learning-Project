"use client";

import { useActionState } from "react";

import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ActionState } from "@/server/action-state";
import type { ResultQuestion } from "@/server/exams/dto";

/** US-36: chấm các câu tự luận (điểm ≤ điểm của câu, nhận xét). Ô điểm trống = chưa chấm câu đó. */
export function GradeForm({
  action,
  essays,
  locked,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  essays: ResultQuestion[];
  locked: boolean;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="grid gap-4" aria-label="Chấm tự luận">
      {essays.map((question) => (
        <fieldset
          key={question.questionId}
          className="border-line grid gap-2 rounded-lg border bg-white p-4 text-sm"
          data-testid="essay-grade"
        >
          <legend className="px-1 font-semibold">
            Câu {question.orderNo} (tối đa {question.point} điểm)
          </legend>
          <p className="whitespace-pre-line">{question.description}</p>
          <p className="bg-neutral-50 p-2 whitespace-pre-line">{question.answerText || "(bỏ trống)"}</p>
          <input type="hidden" name="questionId" value={question.questionId} />
          <label className="grid gap-1 text-xs font-semibold">
            Điểm câu {question.orderNo}
            <Input
              name="point"
              inputMode="decimal"
              defaultValue={question.pointEarned ?? ""}
              disabled={locked}
              className="max-w-32"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            Nhận xét câu {question.orderNo}
            <Textarea
              name="comment"
              rows={2}
              defaultValue={question.teacherComment ?? ""}
              disabled={locked}
            />
          </label>
        </fieldset>
      ))}
      <FormMessage state={state} />
      {locked ? null : <SubmitButton className="w-fit">Lưu điểm</SubmitButton>}
    </form>
  );
}
