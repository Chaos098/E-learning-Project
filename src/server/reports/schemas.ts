import { z } from "zod";

const year = z.coerce.number().int().min(2000).max(2100);

/** Bộ lọc màn thống kê thu chi (US-60). */
export const financeFilterSchema = z.object({
  view: z.enum(["quarter", "year"]).catch("quarter"),
  year,
  quarter: z.coerce.number().int().min(1).max(4),
});

export type FinanceFilterInput = z.input<typeof financeFilterSchema>;

/** Bộ lọc thống kê theo môn và ngưỡng "Cân nhắc ngừng" (US-61, Q-66). */
export const courseFilterSchema = z.object({
  year,
  quarter: z.coerce.number().int().min(1).max(4).nullable(),
  minStudents: z.coerce
    .number({ error: "Ngưỡng học viên phải là số." })
    .int()
    .min(1, { error: "Ngưỡng học viên tối thiểu là 1." })
    .max(10000),
  months: z.coerce
    .number({ error: "Số tháng phải là số." })
    .int()
    .min(1, { error: "Số tháng tối thiểu là 1." })
    .max(60, { error: "Số tháng tối đa là 60." }),
});

export type CourseFilterInput = z.input<typeof courseFilterSchema>;
