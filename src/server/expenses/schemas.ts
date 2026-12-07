import { z } from "zod";

import { dateInput, money } from "@/lib/validation";

/** Gợi ý loại chi (ô nhập vẫn cho gõ loại khác). */
export const EXPENSE_CATEGORIES = [
  "Mặt bằng",
  "Điện nước",
  "Quảng cáo",
  "Phần mềm",
  "Thiết bị",
  "Văn phòng phẩm",
  "Khác",
];

/** US-59: một khoản chi khác ngoài lương. */
export const expenseSchema = z.object({
  expenseDate: dateInput("Ngày chi"),
  category: z
    .string()
    .trim()
    .min(2, { error: "Loại chi tối thiểu 2 ký tự." })
    .max(100, { error: "Loại chi tối đa 100 ký tự." }),
  amount: money("Số tiền").refine((value) => value > 0, { error: "Số tiền phải lớn hơn 0." }),
  note: z
    .string()
    .trim()
    .max(1000, { error: "Ghi chú tối đa 1000 ký tự." })
    .optional()
    .transform((value) => (value ? value : null)),
});

export type ExpenseInput = z.input<typeof expenseSchema>;

export const expenseIdSchema = z.coerce.number({ error: "Mã khoản chi không hợp lệ." }).int().positive();
