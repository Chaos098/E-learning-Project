"use client";

import { useActionState } from "react";

import { TextAreaField, TextField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import type { ActionState } from "@/server/action-state";

/** US-41: thêm câu hỏi cho quiz trắc nghiệm: điểm, 2 – 4 phương án, đúng 1 đáp án đúng. */
export function QuizQuestionForm({
  action,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [state, formAction] = useActionState(action, {});
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="grid gap-3" aria-label="Thêm câu hỏi quiz">
      <TextAreaField name="content" label="Nội dung câu hỏi" rows={2} errors={errors.content} />
      <TextField
        name="point"
        label="Điểm của câu"
        inputMode="decimal"
        defaultValue="1"
        errors={errors.point}
      />
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Phương án (chọn đáp án đúng)</legend>
        {[1, 2, 3, 4].map((index) => (
          <div key={index} className="flex items-center gap-2">
            <input
              type="radio"
              name="correct"
              value={index}
              aria-label={`Phương án ${index} là đáp án đúng`}
              className="size-4"
            />
            <Input name="options" aria-label={`Phương án ${index}`} placeholder={`Phương án ${index}`} />
          </div>
        ))}
        {errors.options?.length || errors.correct?.length ? (
          <p className="text-er text-xs">{errors.options?.[0] ?? errors.correct?.[0]}</p>
        ) : null}
      </fieldset>
      <FormMessage state={state} />
      <SubmitButton className="w-fit">Thêm câu hỏi</SubmitButton>
    </form>
  );
}
