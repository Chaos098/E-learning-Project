"use client";

import { useActionState, useState } from "react";

import { SelectField, TextAreaField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import type { ActionState } from "@/server/action-state";

const OPTION_SLOTS = 6;

/** US-26, US-27: soạn câu trắc nghiệm (2 – 6 phương án, đúng 1 đáp án đúng) hoặc câu tự luận. */
export function QuestionForm({
  action,
  courseId,
  initial,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  courseId: number;
  initial?: { type: "SINGLE" | "ESSAY"; description: string; options: string[]; correct: number | null };
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const [type, setType] = useState(initial?.type ?? "SINGLE");
  const values = state.values ?? {};
  const errors = state.fieldErrors ?? {};
  const options = initial?.options ?? [];
  return (
    <form action={formAction} className="grid gap-3" aria-label="Soạn câu hỏi">
      <input type="hidden" name="courseId" value={courseId} />
      <SelectField
        name="type"
        label="Loại câu hỏi"
        value={type}
        onChange={(event) => setType(event.target.value as "SINGLE" | "ESSAY")}
        errors={errors.type}
      >
        <option value="SINGLE">Trắc nghiệm 1 đáp án</option>
        <option value="ESSAY">Tự luận</option>
      </SelectField>
      <TextAreaField
        name="description"
        label="Nội dung câu hỏi"
        rows={3}
        defaultValue={values.description ?? initial?.description ?? ""}
        errors={errors.description}
      />
      {type === "SINGLE" ? (
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium">
            Phương án (chọn đúng 1 đáp án đúng, bỏ trống ô không dùng)
          </legend>
          {Array.from({ length: OPTION_SLOTS }, (_, index) => (
            <div key={index} className="flex items-center gap-2">
              <input
                type="radio"
                name="correct"
                value={index + 1}
                defaultChecked={initial?.correct === index + 1}
                aria-label={`Phương án ${index + 1} là đáp án đúng`}
                className="size-4"
              />
              <Input
                name="options"
                aria-label={`Phương án ${index + 1}`}
                placeholder={`Phương án ${index + 1}`}
                defaultValue={options[index] ?? ""}
              />
            </div>
          ))}
          {errors.options?.length || errors.correct?.length ? (
            <p className="text-er text-xs">{errors.options?.[0] ?? errors.correct?.[0]}</p>
          ) : null}
        </fieldset>
      ) : (
        <p className="text-subtle text-xs">
          Câu tự luận không có phương án; giảng viên chấm tay sau khi học viên nộp bài.
        </p>
      )}
      <FormMessage state={state} />
      <SubmitButton className="w-fit">{submitLabel}</SubmitButton>
    </form>
  );
}
