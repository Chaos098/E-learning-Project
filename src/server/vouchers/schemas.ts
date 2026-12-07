import { z } from "zod";

import { dateTimeInput, money } from "@/lib/validation";

const optionalMoney = (label: string) =>
  z
    .string()
    .optional()
    .transform((value) => (value && value.trim() ? value : undefined))
    .pipe(money(label).optional())
    .transform((value) => value ?? null);

/** US-54: mẫu voucher môn (chọn môn) hoặc voucher hoá đơn (có giá trị đơn tối thiểu). */
export const voucherSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .optional()
      .transform((value) => value ?? "")
      .pipe(
        z.string().regex(/^([A-Z0-9-]{3,50})?$/, {
          error: "Mã voucher gồm 3 – 50 ký tự chữ không dấu, số hoặc dấu gạch ngang.",
        }),
      ),
    name: z
      .string()
      .trim()
      .min(3, { error: "Tên voucher tối thiểu 3 ký tự." })
      .max(200, { error: "Tên voucher tối đa 200 ký tự." }),
    scope: z.enum(["COURSE", "ORDER"], { error: "Hãy chọn loại voucher." }),
    discountType: z.enum(["PERCENT", "AMOUNT"], { error: "Hãy chọn hình thức giảm." }),
    discountValue: money("Mức giảm"),
    maxDiscount: optionalMoney("Mức giảm tối đa"),
    minOrderValue: optionalMoney("Giá trị đơn tối thiểu"),
    validFrom: dateTimeInput("Ngày bắt đầu"),
    validTo: dateTimeInput("Hạn dùng"),
    courseIds: z.array(z.coerce.number().int().positive()).transform((ids) => [...new Set(ids)]),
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
    if (data.scope === "COURSE" && data.courseIds.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["courseIds"],
        message: "Voucher môn phải chọn ít nhất một môn.",
      });
    }
    if (data.scope === "COURSE" && data.minOrderValue !== null) {
      ctx.addIssue({
        code: "custom",
        path: ["minOrderValue"],
        message: "Giá trị đơn tối thiểu chỉ dùng với voucher hoá đơn.",
      });
    }
    if (data.validTo.getTime() <= data.validFrom.getTime()) {
      ctx.addIssue({ code: "custom", path: ["validTo"], message: "Hạn dùng phải sau ngày bắt đầu." });
    }
  });

export type VoucherInput = z.input<typeof voucherSchema>;

export const voucherIdSchema = z.coerce.number({ error: "Mã voucher không hợp lệ." }).int().positive();

/** US-54: tặng cho một hoặc nhiều học viên — chọn trong danh sách và / hoặc dán email, mỗi dòng một email. */
export const grantVoucherSchema = z
  .object({
    studentIds: z.array(z.coerce.number().int().positive()).transform((ids) => [...new Set(ids)]),
    emails: z
      .string()
      .optional()
      .transform((value) => [
        ...new Set(
          (value ?? "")
            .split(/[\s,;]+/)
            .map((email) => email.trim().toLowerCase())
            .filter(Boolean),
        ),
      ]),
  })
  .refine((data) => data.studentIds.length + data.emails.length > 0, {
    error: "Hãy chọn ít nhất một học viên hoặc nhập email.",
    path: ["studentIds"],
  })
  .refine((data) => data.studentIds.length + data.emails.length <= 5000, {
    error: "Mỗi lần tặng tối đa 5.000 học viên.",
    path: ["emails"],
  });

export type GrantVoucherInput = z.input<typeof grantVoucherSchema>;
