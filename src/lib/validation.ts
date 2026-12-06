// Bộ kiểm tra dữ liệu dùng chung cho các lược đồ Zod (tiền, ngày giờ). Không phụ thuộc nghiệp vụ.
import { z } from "zod";

import { parseDateInput, parseDateTimeInput } from "@/lib/format";

export const MAX_MONEY = 1_000_000_000;

/**
 * Số tiền VND: số nguyên ≥ 0. Nhận "2000000" hoặc "2.000.000" (dấu chấm phân cách hàng nghìn).
 * "1500.5" hay "1,5" bị từ chối, không tự hiểu thành số khác.
 */
export const money = (label: string) =>
  z
    .string()
    .transform((value) => value.replace(/[\s₫]/g, ""))
    .pipe(
      z.string().regex(/^(\d+|\d{1,3}(\.\d{3})+)$/, {
        error: `${label} phải là số nguyên đồng, ví dụ 2000000 hoặc 2.000.000.`,
      }),
    )
    .transform((value) => Number(value.replace(/\./g, "")))
    .refine((value) => value <= MAX_MONEY, { error: `${label} tối đa 1.000.000.000 ₫.` });

/** Ngày "yyyy-MM-dd" của ô `<input type="date">`. */
export const dateInput = (label: string) =>
  z
    .string()
    .trim()
    .transform((value, ctx) => {
      const parsed = parseDateInput(value);
      if (!parsed) {
        ctx.addIssue({ code: "custom", message: `${label} không hợp lệ.` });
        return z.NEVER;
      }
      return parsed;
    });

/** Ngày giờ "yyyy-MM-ddTHH:mm" của ô `<input type="datetime-local">`, hiểu theo giờ Việt Nam. */
export const dateTimeInput = (label: string) =>
  z
    .string()
    .trim()
    .transform((value, ctx) => {
      const parsed = parseDateTimeInput(value);
      if (!parsed) {
        ctx.addIssue({ code: "custom", message: `${label} không hợp lệ.` });
        return z.NEVER;
      }
      return parsed;
    });

/** Danh sách id dương không trùng (ô chọn nhiều, `formData.getAll`). */
export const idList = (message: string) =>
  z
    .array(z.coerce.number().int().positive())
    .min(1, { error: message })
    .transform((ids) => [...new Set(ids)]);
