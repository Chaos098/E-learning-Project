"use client";

import { useActionState, useState } from "react";

import { FieldError, FormMessage } from "@/components/form-message";
import { SelectField, TextField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/server/action-state";

/** US-54: form tạo mẫu voucher môn hoặc voucher hoá đơn. */
export function VoucherForm({
  action,
  courses,
  defaultFrom,
  defaultTo,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  courses: { id: number; name: string }[];
  defaultFrom: string;
  defaultTo: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const values = state.values ?? {};
  const [scope, setScope] = useState(values.scope ?? "ORDER");
  const [type, setType] = useState(values.discountType ?? "AMOUNT");
  const errors = state.fieldErrors ?? {};
  const selected = new Set((values.courseIds ?? "").split(",").filter(Boolean).map(Number));
  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-2" noValidate>
      <TextField
        name="name"
        label="Tên voucher"
        required
        defaultValue={values.name ?? ""}
        errors={errors.name}
      />
      <TextField
        name="code"
        label="Mã voucher (bỏ trống để hệ thống tự sinh)"
        defaultValue={values.code ?? ""}
        errors={errors.code}
        hint="Chữ không dấu, số, dấu gạch ngang; ví dụ TET-2027."
      />
      <SelectField
        name="scope"
        label="Loại voucher"
        value={scope}
        onChange={(event) => setScope(event.target.value)}
        errors={errors.scope}
      >
        <option value="ORDER">Voucher hoá đơn — giảm trên tổng đơn</option>
        <option value="COURSE">Voucher môn — giảm cho các môn được chọn</option>
      </SelectField>
      <SelectField
        name="discountType"
        label="Hình thức giảm"
        value={type}
        onChange={(event) => setType(event.target.value)}
        errors={errors.discountType}
      >
        <option value="AMOUNT">Giảm số tiền</option>
        <option value="PERCENT">Giảm theo phần trăm</option>
      </SelectField>
      <div className="grid gap-4 sm:col-span-2 sm:grid-cols-3">
        <TextField
          name="discountValue"
          label={type === "PERCENT" ? "Mức giảm (%)" : "Số tiền giảm (đồng)"}
          inputMode="numeric"
          required
          defaultValue={values.discountValue ?? ""}
          errors={errors.discountValue}
        />
        {type === "PERCENT" ? (
          <TextField
            name="maxDiscount"
            label="Giảm tối đa (đồng, không bắt buộc)"
            inputMode="numeric"
            defaultValue={values.maxDiscount ?? ""}
            errors={errors.maxDiscount}
          />
        ) : (
          <input type="hidden" name="maxDiscount" value="" />
        )}
        {scope === "ORDER" ? (
          <TextField
            name="minOrderValue"
            label="Đơn tối thiểu (đồng, theo giá gốc, không bắt buộc)"
            inputMode="numeric"
            defaultValue={values.minOrderValue ?? ""}
            errors={errors.minOrderValue}
          />
        ) : (
          <input type="hidden" name="minOrderValue" value="" />
        )}
      </div>
      <TextField
        name="validFrom"
        label="Dùng từ"
        type="datetime-local"
        required
        defaultValue={values.validFrom ?? defaultFrom}
        errors={errors.validFrom}
      />
      <TextField
        name="validTo"
        label="Hạn dùng"
        type="datetime-local"
        required
        defaultValue={values.validTo ?? defaultTo}
        errors={errors.validTo}
      />
      {scope === "COURSE" ? (
        <fieldset className="grid gap-2 sm:col-span-2">
          <legend className="mb-1 text-sm font-medium">Môn học áp dụng</legend>
          <div className="grid gap-1 sm:grid-cols-2">
            {courses.map((course) => (
              <label key={course.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="courseIds"
                  value={course.id}
                  defaultChecked={selected.has(course.id)}
                />
                {course.name}
              </label>
            ))}
          </div>
          <FieldError id="courseIds-error" errors={errors.courseIds} />
        </fieldset>
      ) : null}
      <p className="text-subtle text-xs sm:col-span-2">
        Voucher chỉ dùng cho đơn trả đủ, mỗi đơn tối đa một voucher và không cộng dồn với khuyến mãi: voucher
        hoá đơn bỏ mọi khuyến mãi trong đơn; voucher môn chỉ bỏ khuyến mãi của các lớp thuộc môn áp dụng.
      </p>
      <div className="grid gap-2 sm:col-span-2">
        <FormMessage state={state} />
        <SubmitButton className="w-fit">Tạo voucher</SubmitButton>
      </div>
    </form>
  );
}
