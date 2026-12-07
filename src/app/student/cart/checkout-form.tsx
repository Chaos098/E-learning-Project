"use client";

import { useActionState, useState } from "react";

import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { formatVnd } from "@/lib/format";
import type { ActionState } from "@/server/action-state";
import type { CartTotals } from "@/server/enrollments/dto";

type Plan = "FULL" | "FULL_VOUCHER" | "DEPOSIT";

/**
 * US-17: chọn trả đủ hoặc đặt cọc rồi tạo đơn. Khuyến mãi và voucher chỉ áp dụng khi trả đủ (BR-27).
 * US-56: khi đã chọn voucher, hiện hai tổng "dùng khuyến mãi" và "dùng voucher" để học viên tự chọn (G-8).
 */
export function CheckoutForm({
  action,
  full,
  deposit,
  voucher,
  disabled,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  full: CartTotals;
  deposit: CartTotals;
  voucher: { studentVoucherId: number; code: string; totals: CartTotals } | null;
  disabled: boolean;
}) {
  const [state, formAction] = useActionState(action, {});
  const [plan, setPlan] = useState<Plan>(
    (state.values?.paymentPlan as Plan | undefined) ?? (voucher ? "FULL_VOUCHER" : "FULL"),
  );
  const current: Plan = plan === "FULL_VOUCHER" && !voucher ? "FULL" : plan;
  const canDeposit = deposit.deposit > 0;
  return (
    <form action={formAction} className="grid gap-3">
      {voucher ? <input type="hidden" name="studentVoucherId" value={voucher.studentVoucherId} /> : null}
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Cách thanh toán</legend>
        <label className="flex cursor-pointer items-start gap-2 rounded-md border border-neutral-200 p-3 has-checked:border-blue-600 has-checked:bg-blue-50">
          <input
            type="radio"
            name="paymentPlan"
            value="FULL"
            checked={current === "FULL"}
            onChange={() => setPlan("FULL")}
            className="mt-1"
          />
          <span className="text-sm">
            <b>
              Trả đủ{voucher ? ", dùng khuyến mãi" : " học phí"}: {formatVnd(full.tuition)}
            </b>
            {full.discountTotal > 0 ? (
              <span className="block text-green-700">
                Đã giảm {formatVnd(full.discountTotal)} nhờ khuyến mãi (giá gốc{" "}
                {formatVnd(full.originalTotal)})
              </span>
            ) : null}
          </span>
        </label>
        {voucher ? (
          <label className="flex cursor-pointer items-start gap-2 rounded-md border border-neutral-200 p-3 has-checked:border-blue-600 has-checked:bg-blue-50">
            <input
              type="radio"
              name="paymentPlan"
              value="FULL_VOUCHER"
              checked={current === "FULL_VOUCHER"}
              onChange={() => setPlan("FULL_VOUCHER")}
              className="mt-1"
            />
            <span className="text-sm">
              <b>
                Trả đủ, dùng voucher {voucher.code}: {formatVnd(voucher.totals.tuition)}
              </b>
              <span className="block text-green-700">
                Giảm {formatVnd(voucher.totals.discountTotal)} so với giá gốc{" "}
                {formatVnd(voucher.totals.originalTotal)}
                {voucher.totals.tuition < full.tuition
                  ? ` · rẻ hơn dùng khuyến mãi ${formatVnd(full.tuition - voucher.totals.tuition)}`
                  : voucher.totals.tuition > full.tuition
                    ? ` · đắt hơn dùng khuyến mãi ${formatVnd(voucher.totals.tuition - full.tuition)}`
                    : " · bằng giá dùng khuyến mãi"}
              </span>
            </span>
          </label>
        ) : null}
        <label
          className={`flex items-start gap-2 rounded-md border border-neutral-200 p-3 has-checked:border-blue-600 has-checked:bg-blue-50 ${canDeposit ? "cursor-pointer" : "opacity-60"}`}
        >
          <input
            type="radio"
            name="paymentPlan"
            value="DEPOSIT"
            checked={current === "DEPOSIT"}
            onChange={() => setPlan("DEPOSIT")}
            disabled={!canDeposit}
            className="mt-1"
          />
          <span className="text-sm">
            <b>Đặt cọc trước: {formatVnd(deposit.deposit)}</b>
            <span className="block text-neutral-600">
              Trả phần còn lại {formatVnd(deposit.tuition - deposit.deposit)} sau. Đặt cọc thì tính theo giá
              gốc {formatVnd(deposit.tuition)}, không áp dụng khuyến mãi và voucher; phải trả đủ mới được thi
              cuối kỳ.
            </span>
          </span>
        </label>
      </fieldset>
      <FormMessage state={state} />
      <SubmitButton disabled={disabled} pendingText="Đang tạo đơn…">
        Tạo đơn và thanh toán
      </SubmitButton>
    </form>
  );
}
