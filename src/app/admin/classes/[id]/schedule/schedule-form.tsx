"use client";

import { useActionState } from "react";

import { TextField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/server/action-state";

const DAYS = [
  { value: 2, label: "Thứ 2" },
  { value: 3, label: "Thứ 3" },
  { value: 4, label: "Thứ 4" },
  { value: 5, label: "Thứ 5" },
  { value: 6, label: "Thứ 6" },
  { value: 7, label: "Thứ 7" },
  { value: 8, label: "Chủ nhật" },
];

/** US-45, Q-95 đề xuất 1: lịch học theo tuần, ví dụ "Thứ 2 và Thứ 4, 18:00 – 20:00". */
export function ScheduleForm({
  action,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [state, formAction] = useActionState(action, {});
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="grid gap-3" aria-label="Lịch học">
      <fieldset className="flex flex-wrap gap-3">
        <legend className="mb-1 text-sm font-medium">Buổi trong tuần</legend>
        {DAYS.map((day) => (
          <label key={day.value} className="flex items-center gap-1.5 text-sm">
            <input type="checkbox" name="weekdays" value={day.value} className="size-4" />
            {day.label}
          </label>
        ))}
      </fieldset>
      {errors.weekdays?.length ? <p className="text-er text-xs">{errors.weekdays[0]}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          type="time"
          name="startTime"
          label="Giờ bắt đầu"
          defaultValue="18:00"
          errors={errors.startTime}
        />
        <TextField
          type="time"
          name="endTime"
          label="Giờ kết thúc"
          defaultValue="20:00"
          errors={errors.endTime}
        />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="w-fit">Tạo lịch học</SubmitButton>
    </form>
  );
}
