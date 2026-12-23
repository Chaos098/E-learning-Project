"use client";

import { useActionState, useState } from "react";

import { FileField } from "@/components/file-field";
import { SelectField, TextAreaField, TextField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/server/action-state";

type Values = {
  sectionId?: string;
  title?: string;
  type?: string;
  description?: string;
  timeLimit?: string;
  dueAt?: string;
};

/** US-41: tạo / sửa quiz. Bắt buộc chọn dạng: trắc nghiệm (giới hạn phút) hoặc nộp file (mô tả, file đề, hạn nộp). */
export function QuizForm({
  action,
  sections,
  initial,
  typeLocked,
  submitLabel,
  maxMb,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  /** Có danh sách chương khi tạo mới; khi sửa thì chương cố định (truyền qua `initial.sectionId`). */
  sections?: { id: number; label: string }[];
  initial: Values;
  typeLocked?: boolean;
  submitLabel: string;
  maxMb: number;
}) {
  const [state, formAction] = useActionState(action, {});
  const values: Values = { ...initial, ...state.values };
  const [type, setType] = useState(values.type ?? "MCQ");
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="grid gap-3" aria-label="Thông tin quiz">
      {sections ? (
        <SelectField
          name="sectionId"
          label="Chương"
          defaultValue={values.sectionId}
          errors={errors.sectionId}
        >
          {sections.map((section) => (
            <option key={section.id} value={section.id}>
              {section.label}
            </option>
          ))}
        </SelectField>
      ) : (
        <input type="hidden" name="sectionId" value={values.sectionId} />
      )}
      <TextField name="title" label="Tiêu đề quiz" defaultValue={values.title} errors={errors.title} />
      {typeLocked ? (
        <input type="hidden" name="type" value={type} />
      ) : (
        <SelectField
          name="type"
          label="Dạng quiz"
          value={type}
          onChange={(event) => setType(event.target.value)}
          errors={errors.type}
        >
          <option value="MCQ">Trắc nghiệm (làm tối đa 2 lần)</option>
          <option value="FILE">Nộp file (1 lần, có hạn nộp)</option>
        </SelectField>
      )}
      <TextAreaField
        name="description"
        label={type === "FILE" ? "Mô tả đề" : "Mô tả (không bắt buộc)"}
        rows={3}
        defaultValue={values.description}
        errors={errors.description}
      />
      {type === "MCQ" ? (
        <TextField
          type="number"
          min={1}
          name="timeLimit"
          label="Thời gian mỗi lần làm (phút)"
          defaultValue={values.timeLimit}
          errors={errors.timeLimit}
        />
      ) : (
        <>
          <TextField
            type="datetime-local"
            name="dueAt"
            label="Hạn nộp"
            defaultValue={values.dueAt}
            errors={errors.dueAt}
          />
          {sections ? null : <FileField name="attachment" label="File đề (không bắt buộc)" maxMb={maxMb} />}
        </>
      )}
      <FormMessage state={state} />
      <SubmitButton className="w-fit">{submitLabel}</SubmitButton>
    </form>
  );
}
