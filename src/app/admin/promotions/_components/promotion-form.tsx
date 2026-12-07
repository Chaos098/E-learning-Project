"use client";

import { useActionState, useState } from "react";

import { FieldError, FormMessage } from "@/components/form-message";
import { SelectField, TextAreaField, TextField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/server/action-state";

export type PromotionInitial = {
  name: string;
  description: string;
  discountType: "PERCENT" | "AMOUNT";
  discountValue: string;
  maxDiscount: string;
  startAt: string;
  endAt: string;
  courseIds: number[];
};

/** US-51: form tạo / sửa chương trình khuyến mãi. Chương trình đã bắt đầu thì khoá mức giảm và thời gian. */
export function PromotionForm({
  action,
  courses,
  initial,
  locked,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  courses: { id: number; name: string }[];
  initial?: PromotionInitial;
  locked?: boolean;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const value = (key: Exclude<keyof PromotionInitial, "courseIds">) =>
    state.values?.[key] ?? initial?.[key] ?? "";
  const [type, setType] = useState<string>(value("discountType") || "PERCENT");
  const errors = state.fieldErrors ?? {};
  const original = new Set(initial?.courseIds ?? []);
  const selected =
    state.values?.courseIds !== undefined
      ? new Set(state.values.courseIds.split(",").filter(Boolean).map(Number))
      : original;
  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-2" noValidate>
      <TextField
        name="name"
        label="Tên chương trình"
        required
        defaultValue={value("name")}
        errors={errors.name}
        className="sm:col-span-2"
      />
      <TextAreaField
        name="description"
        label="Mô tả"
        defaultValue={value("description")}
        errors={errors.description}
        className="sm:col-span-2"
      />
      {locked ? (
        <>
          {/* Chương trình đã bắt đầu: gửi lại giá trị cũ, không cho sửa (US-51). */}
          <input type="hidden" name="discountType" value={value("discountType")} />
          <input type="hidden" name="discountValue" value={value("discountValue")} />
          <input type="hidden" name="maxDiscount" value={value("maxDiscount")} />
          <input type="hidden" name="startAt" value={value("startAt")} />
          <input type="hidden" name="endAt" value={value("endAt")} />
          <p className="rounded-md bg-neutral-50 p-3 text-sm text-neutral-600 sm:col-span-2">
            Chương trình đã bắt đầu nên không đổi được mức giảm và thời gian; chỉ sửa tên, mô tả và thêm môn
            học.
          </p>
        </>
      ) : (
        <>
          <SelectField
            name="discountType"
            label="Hình thức giảm"
            value={type}
            onChange={(event) => setType(event.target.value)}
            errors={errors.discountType}
          >
            <option value="PERCENT">Giảm theo phần trăm</option>
            <option value="AMOUNT">Giảm số tiền cố định mỗi lớp</option>
          </SelectField>
          <TextField
            name="discountValue"
            label={type === "PERCENT" ? "Mức giảm (%)" : "Số tiền giảm (đồng)"}
            inputMode="numeric"
            required
            defaultValue={value("discountValue")}
            errors={errors.discountValue}
            hint={type === "AMOUNT" ? "Giảm theo số tiền vẫn được hiển thị thành % (làm tròn)." : undefined}
          />
          {type === "PERCENT" ? (
            <TextField
              name="maxDiscount"
              label="Giảm tối đa (đồng, không bắt buộc)"
              inputMode="numeric"
              defaultValue={value("maxDiscount")}
              errors={errors.maxDiscount}
            />
          ) : (
            <input type="hidden" name="maxDiscount" value="" />
          )}
          <div className="hidden sm:block" />
          <TextField
            name="startAt"
            label="Bắt đầu"
            type="datetime-local"
            required
            defaultValue={value("startAt")}
            errors={errors.startAt}
          />
          <TextField
            name="endAt"
            label="Kết thúc"
            type="datetime-local"
            required
            defaultValue={value("endAt")}
            errors={errors.endAt}
          />
        </>
      )}
      <fieldset className="grid gap-2 sm:col-span-2">
        <legend className="mb-1 text-sm font-medium">
          Môn học áp dụng (mọi lớp đang nhận đăng ký của môn)
        </legend>
        <div className="grid gap-1 sm:grid-cols-2">
          {courses.map((course) => (
            <label key={course.id} className="flex items-center gap-2 text-sm">
              {locked && original.has(course.id) ? (
                <>
                  {/* Chương trình đã bắt đầu: không bỏ được môn đã có. */}
                  <input type="hidden" name="courseIds" value={course.id} />
                  <input type="checkbox" checked disabled aria-label={`${course.name} (đã áp dụng)`} />
                </>
              ) : (
                <input
                  type="checkbox"
                  name="courseIds"
                  value={course.id}
                  defaultChecked={selected.has(course.id)}
                />
              )}
              {course.name}
            </label>
          ))}
        </div>
        <FieldError id="courseIds-error" errors={errors.courseIds} />
      </fieldset>
      <div className="grid gap-2 sm:col-span-2">
        <FormMessage state={state} />
        <SubmitButton className="w-fit">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
