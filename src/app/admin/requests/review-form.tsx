"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/server/action-state";

/** US-15: duyệt (chọn giảng viên khác) hoặc từ chối đề xuất không dạy. */
export function ReviewForm({
  action,
  teachers,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  teachers: { id: number; label: string }[];
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="grid gap-2 text-sm" aria-label="Xử lý đề xuất">
      <label className="grid gap-1 text-xs font-semibold">
        Giảng viên thay thế (khi duyệt)
        <select
          name="newTeacherId"
          className="border-line h-9 rounded-md border bg-white px-2 text-sm font-normal"
        >
          <option value="">— Chọn giảng viên —</option>
          {teachers.map((teacher) => (
            <option key={teacher.id} value={teacher.id}>
              {teacher.label}
            </option>
          ))}
        </select>
      </label>
      <div className="flex gap-2">
        <SubmitButton size="sm" name="decision" value="APPROVED">
          Duyệt và đổi giảng viên
        </SubmitButton>
        <SubmitButton size="sm" variant="outline" name="decision" value="REJECTED">
          Từ chối
        </SubmitButton>
      </div>
      {state.message ? (
        <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-ok text-xs" : "text-er text-xs"}>
          {state.fieldErrors?.newTeacherId?.[0] ?? state.message}
        </p>
      ) : null}
    </form>
  );
}
