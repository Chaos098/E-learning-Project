import { z } from "zod";

import { dateInput, dateTimeInput } from "@/lib/validation";
import { minutesOfDay, WEEKDAYS } from "@/server/shared/payroll";

const id = (message: string) => z.coerce.number({ error: message }).int().positive({ error: message });

export const classIdSchema = id("Mã lớp không hợp lệ.");
export const sessionIdSchema = id("Mã buổi học không hợp lệ.");
export const salaryIdSchema = id("Mã bảng lương không hợp lệ.");

const time = (label: string) =>
  z
    .string()
    .trim()
    .transform((value, ctx) => {
      const minutes = minutesOfDay(value);
      if (minutes === null) {
        ctx.addIssue({ code: "custom", message: `${label} có dạng giờ:phút, ví dụ 18:00.` });
        return z.NEVER;
      }
      return minutes;
    });

/** US-45, Q-95 đề xuất 1: lịch học theo tuần của lớp. */
export const scheduleSchema = z
  .object({
    weekdays: z
      .array(z.coerce.number().int())
      .transform((days) => [...new Set(days)].filter((day) => (WEEKDAYS as readonly number[]).includes(day)))
      .refine((days) => days.length > 0, { error: "Hãy chọn ít nhất một buổi trong tuần." }),
    startTime: time("Giờ bắt đầu"),
    endTime: time("Giờ kết thúc"),
  })
  .superRefine((data, ctx) => {
    if (data.endTime <= data.startTime) {
      ctx.addIssue({ code: "custom", path: ["endTime"], message: "Giờ kết thúc phải sau giờ bắt đầu." });
    }
  });

export type ScheduleInput = z.input<typeof scheduleSchema>;

/** Q-95 đề xuất 6: Admin sửa chấm công khi giảng viên quên bấm, bắt buộc ghi lý do. */
export const adjustSchema = z
  .object({
    checkInAt: z
      .string()
      .optional()
      .transform((value) => value ?? "")
      .pipe(z.union([z.literal(""), dateTimeInput("Giờ vào ca")]))
      .transform((value) => (value === "" ? null : value)),
    checkOutAt: z
      .string()
      .optional()
      .transform((value) => value ?? "")
      .pipe(z.union([z.literal(""), dateTimeInput("Giờ ra ca")]))
      .transform((value) => (value === "" ? null : value)),
    reason: z.string().trim().min(5, { error: "Hãy ghi lý do sửa (tối thiểu 5 ký tự)." }).max(1000),
  })
  .superRefine((data, ctx) => {
    if (data.checkOutAt && !data.checkInAt) {
      ctx.addIssue({ code: "custom", path: ["checkInAt"], message: "Có giờ ra ca thì phải có giờ vào ca." });
    }
    if (data.checkInAt && data.checkOutAt && data.checkOutAt.getTime() < data.checkInAt.getTime()) {
      ctx.addIssue({ code: "custom", path: ["checkOutAt"], message: "Giờ ra ca phải sau giờ vào ca." });
    }
  });

export type AdjustInput = z.input<typeof adjustSchema>;

/** Q-83, Q-95 (a): lương theo giờ chung có ngày hiệu lực. */
export const salaryConfigSchema = z.object({
  effectiveFrom: dateInput("Ngày hiệu lực"),
  hourlyRate: z
    .string()
    .trim()
    .transform((value) => value.replace(/[.\s₫]/g, ""))
    .pipe(z.string().regex(/^\d+$/, { error: "Lương theo giờ là số nguyên đồng." }))
    .transform(Number)
    .refine((value) => value > 0 && value <= 100_000_000, {
      error: "Lương theo giờ từ 1 ₫ tới 100.000.000 ₫.",
    }),
});

export type SalaryConfigInput = z.input<typeof salaryConfigSchema>;

export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, { error: "Tháng có dạng yyyy-MM." });
