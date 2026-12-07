"use client";

import { useActionState } from "react";

import { TextAreaField, TextField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/server/action-state";

/** US-30, US-31: lên lịch thi và random đề (gửi lại để random lại khi đề chưa mở). */
export function ExamScheduleForm({
  action,
  initial,
  available,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  initial: Record<string, string>;
  available: { single: number; essay: number };
}) {
  const [state, formAction] = useActionState(action, {});
  const values = { ...initial, ...state.values };
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="grid gap-3" aria-label="Lên lịch thi">
      <TextField name="name" label="Tên đề thi" defaultValue={values.name} errors={errors.name} />
      <TextAreaField
        name="description"
        label="Mô tả"
        rows={2}
        defaultValue={values.description}
        errors={errors.description}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          type="datetime-local"
          name="openAt"
          label="Giờ mở đề"
          defaultValue={values.openAt}
          errors={errors.openAt}
        />
        <TextField
          type="datetime-local"
          name="closeAt"
          label="Giờ đóng đề"
          defaultValue={values.closeAt}
          errors={errors.closeAt}
        />
        <TextField
          type="number"
          min={1}
          name="durationMinutes"
          label="Thời gian làm bài (phút)"
          defaultValue={values.durationMinutes}
          errors={errors.durationMinutes}
        />
        <TextField
          type="number"
          min={1}
          max={5}
          name="maxAttempts"
          label="Số lần làm"
          defaultValue={values.maxAttempts}
          errors={errors.maxAttempts}
        />
        <TextField
          type="number"
          min={0}
          name="singleCount"
          label="Số câu trắc nghiệm"
          hint={`Ngân hàng có ${available.single} câu đang dùng`}
          defaultValue={values.singleCount}
          errors={errors.singleCount}
        />
        <TextField
          type="number"
          min={0}
          name="essayCount"
          label="Số câu tự luận"
          hint={`Ngân hàng có ${available.essay} câu đang dùng`}
          defaultValue={values.essayCount}
          errors={errors.essayCount}
        />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="w-fit">Lên lịch và random đề</SubmitButton>
    </form>
  );
}
