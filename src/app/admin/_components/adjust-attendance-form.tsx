"use client";

import { useActionState } from "react";

import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/server/action-state";

/** Q-95 đề xuất 6: Admin sửa giờ vào / ra ca của một buổi, bắt buộc ghi lý do. */
export function AdjustAttendanceForm({
  action,
  checkInAt,
  checkOutAt,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  checkInAt: string;
  checkOutAt: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const values = { checkInAt, checkOutAt, reason: "", ...state.values };
  return (
    <form action={formAction} className="grid gap-2 text-xs" aria-label="Sửa chấm công">
      <label className="grid gap-1 font-semibold">
        Giờ vào ca
        <Input type="datetime-local" name="checkInAt" defaultValue={values.checkInAt} />
      </label>
      <label className="grid gap-1 font-semibold">
        Giờ ra ca
        <Input type="datetime-local" name="checkOutAt" defaultValue={values.checkOutAt} />
      </label>
      <label className="grid gap-1 font-semibold">
        Lý do sửa
        <Input name="reason" defaultValue={values.reason} />
      </label>
      <SubmitButton size="sm" className="w-fit">
        Lưu chấm công
      </SubmitButton>
      {state.message ? (
        <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-ok" : "text-er"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
