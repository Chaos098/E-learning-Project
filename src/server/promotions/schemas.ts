import { z } from "zod";

import { dateTimeInput, idList, money } from "@/lib/validation";

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : null));

/** US-51: chương trình khuyến mãi. `discountValue` là % (1 – 100) hoặc số tiền tuỳ `discountType`. */
export const promotionSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, { error: "Tên chương trình tối thiểu 3 ký tự." })
      .max(200, { error: "Tên chương trình tối đa 200 ký tự." }),
    description: optionalText,
    discountType: z.enum(["PERCENT", "AMOUNT"], { error: "Hãy chọn hình thức giảm." }),
    discountValue: money("Mức giảm"),
    maxDiscount: z
      .string()
      .optional()
      .transform((value) => (value && value.trim() ? value : undefined))
      .pipe(money("Mức giảm tối đa").optional())
      .transform((value) => value ?? null),
    startAt: dateTimeInput("Thời gian bắt đầu"),
    endAt: dateTimeInput("Thời gian kết thúc"),
    courseIds: idList("Hãy chọn ít nhất một môn học."),
  })
  .superRefine((data, ctx) => {
    if (data.discountValue <= 0) {
      ctx.addIssue({ code: "custom", path: ["discountValue"], message: "Mức giảm phải lớn hơn 0." });
    }
    if (data.discountType === "PERCENT" && data.discountValue > 100) {
      ctx.addIssue({ code: "custom", path: ["discountValue"], message: "Giảm theo phần trăm tối đa 100%." });
    }
    if (data.discountType === "AMOUNT" && data.maxDiscount !== null) {
      ctx.addIssue({
        code: "custom",
        path: ["maxDiscount"],
        message: "Mức giảm tối đa chỉ dùng khi giảm theo phần trăm.",
      });
    }
    if (data.maxDiscount !== null && data.maxDiscount <= 0) {
      ctx.addIssue({ code: "custom", path: ["maxDiscount"], message: "Mức giảm tối đa phải lớn hơn 0." });
    }
    if (data.endAt.getTime() <= data.startAt.getTime()) {
      ctx.addIssue({
        code: "custom",
        path: ["endAt"],
        message: "Thời gian kết thúc phải sau thời gian bắt đầu.",
      });
    }
  });

export type PromotionInput = z.input<typeof promotionSchema>;

export const promotionIdSchema = z.coerce.number({ error: "Mã chương trình không hợp lệ." }).int().positive();
