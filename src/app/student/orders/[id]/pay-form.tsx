"use client";

import { useActionState } from "react";

import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { formatVnd } from "@/lib/format";
import type { ActionState } from "@/server/action-state";

/**
 * US-18: nút thanh toán giả lập; gửi kèm số tiền đang hiện để server so với giá tính lại (BR-29).
 * Form luôn nằm trên trang (kể cả khi đơn đã hết nợ) để thông báo kết quả không mất khi trang tải lại;
 * nút chỉ hiện khi còn tiền phải trả.
 */
export function PayForm({
  action,
  amount,
  label,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  amount: number;
  label: string;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="grid gap-2">
      <input type="hidden" name="expectedAmount" value={amount} />
      <FormMessage state={state} />
      {amount > 0 ? (
        <SubmitButton pendingText="Đang thanh toán…">
          {label} {formatVnd(amount)}
        </SubmitButton>
      ) : null}
    </form>
  );
}
