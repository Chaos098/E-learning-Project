import { z } from "zod";

import { dateTimeInput } from "@/lib/validation";

const int = (label: string, min: number, max: number) =>
  z.coerce
    .number({ error: `${label} phải là số.` })
    .int({ error: `${label} phải là số nguyên.` })
    .min(min, { error: `${label} tối thiểu là ${min}.` })
    .max(max, { error: `${label} tối đa là ${max}.` });

/** US-30, US-31: lịch thi và số câu random. */
export const scheduleExamSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, { error: "Tên đề thi tối thiểu 3 ký tự." })
      .max(200, { error: "Tên đề thi tối đa 200 ký tự." }),
    description: z
      .string()
      .trim()
      .max(2000, { error: "Mô tả tối đa 2000 ký tự." })
      .optional()
      .transform((value) => (value ? value : null)),
    openAt: dateTimeInput("Giờ mở đề"),
    closeAt: dateTimeInput("Giờ đóng đề"),
    durationMinutes: int("Thời gian làm bài (phút)", 1, 600),
    maxAttempts: int("Số lần làm", 1, 5),
    singleCount: int("Số câu trắc nghiệm", 0, 200),
    essayCount: int("Số câu tự luận", 0, 200),
  })
  .superRefine((data, ctx) => {
    if (data.closeAt.getTime() <= data.openAt.getTime()) {
      ctx.addIssue({ code: "custom", path: ["closeAt"], message: "Giờ đóng đề phải sau giờ mở đề." });
    }
    if (data.singleCount + data.essayCount < 1) {
      ctx.addIssue({ code: "custom", path: ["singleCount"], message: "Đề phải có ít nhất 1 câu." });
    }
  });

export type ScheduleExamInput = z.input<typeof scheduleExamSchema>;

export const examIdSchema = z.coerce.number({ error: "Mã đề không hợp lệ." }).int().positive();
export const answerIdSchema = z.coerce.number({ error: "Mã bài làm không hợp lệ." }).int().positive();
export const classIdSchema = z.coerce.number({ error: "Mã lớp không hợp lệ." }).int().positive();

/** US-34: lưu trả lời một câu (phương án đã chọn hoặc bài viết). */
export const saveAnswerSchema = z.object({
  questionId: z.coerce.number().int().positive(),
  optionId: z
    .union([z.coerce.number().int().positive(), z.null()])
    .optional()
    .transform((value) => value ?? null),
  text: z
    .string()
    .max(20_000, { error: "Bài viết tối đa 20.000 ký tự." })
    .nullable()
    .optional()
    .transform((value) => (value === undefined ? null : value)),
});

export type SaveAnswerInput = z.input<typeof saveAnswerSchema>;

/** US-36: điểm và nhận xét cho từng câu tự luận. Ô điểm bỏ trống = chưa chấm câu đó. */
export const gradeEssaySchema = z.array(
  z.object({
    questionId: z.coerce.number().int().positive(),
    point: z
      .string()
      .trim()
      .transform((value, ctx) => {
        if (value === "") return null;
        const number = Number(value.replace(",", "."));
        if (!Number.isFinite(number) || number < 0) {
          ctx.addIssue({ code: "custom", message: "Điểm phải là số không âm." });
          return z.NEVER;
        }
        return Math.round(number * 100) / 100;
      }),
    comment: z
      .string()
      .trim()
      .max(2000, { error: "Nhận xét tối đa 2000 ký tự." })
      .transform((value) => (value ? value : null)),
  }),
);

export type GradeEssayInput = z.input<typeof gradeEssaySchema>;
