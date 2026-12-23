import { z } from "zod";

import { dateTimeInput } from "@/lib/validation";
import { QUIZ_TYPES } from "@/server/shared/enums";

const id = (message: string) => z.coerce.number({ error: message }).int().positive({ error: message });

/** US-41: quiz của một chương trong lớp. Trắc nghiệm có giới hạn phút; nộp file có mô tả và hạn nộp. */
export const quizSchema = z
  .object({
    sectionId: id("Hãy chọn chương."),
    title: z
      .string()
      .trim()
      .min(3, { error: "Tiêu đề tối thiểu 3 ký tự." })
      .max(200, { error: "Tiêu đề tối đa 200 ký tự." }),
    type: z.enum(QUIZ_TYPES, { error: "Hãy chọn dạng quiz." }),
    description: z
      .string()
      .trim()
      .max(5000, { error: "Mô tả tối đa 5000 ký tự." })
      .optional()
      .transform((value) => (value ? value : null)),
    timeLimit: z
      .string()
      .optional()
      .transform((value, ctx) => {
        if (!value) return null;
        const number = Number(value);
        if (!Number.isInteger(number) || number < 1 || number > 300) {
          ctx.addIssue({ code: "custom", message: "Thời gian làm là số phút từ 1 tới 300." });
          return z.NEVER;
        }
        return number;
      }),
    dueAt: z
      .string()
      .optional()
      .transform((value) => value ?? "")
      .pipe(z.union([z.literal(""), dateTimeInput("Hạn nộp")]))
      .transform((value) => (value === "" ? null : value)),
  })
  .superRefine((data, ctx) => {
    if (data.type === "MCQ" && data.timeLimit === null) {
      ctx.addIssue({
        code: "custom",
        path: ["timeLimit"],
        message: "Quiz trắc nghiệm cần thời gian làm (phút).",
      });
    }
    if (data.type === "FILE" && data.dueAt === null) {
      ctx.addIssue({ code: "custom", path: ["dueAt"], message: "Quiz nộp file cần hạn nộp." });
    }
  });

export type QuizInput = Omit<z.input<typeof quizSchema>, "type"> & { type: string };

/** US-41: câu hỏi của quiz trắc nghiệm: điểm > 0, 2 – 6 phương án, đúng 1 đáp án đúng. */
export const quizQuestionSchema = z
  .object({
    content: z.string().trim().min(3, { error: "Nội dung câu hỏi tối thiểu 3 ký tự." }).max(5000),
    point: z
      .string()
      .trim()
      .transform((value, ctx) => {
        const number = Number(value.replace(",", "."));
        if (!Number.isFinite(number) || number <= 0 || number > 100) {
          ctx.addIssue({ code: "custom", message: "Điểm của câu là số lớn hơn 0, tối đa 100." });
          return z.NEVER;
        }
        return Math.round(number * 100) / 100;
      }),
    options: z.array(z.string().trim().max(1000)).default([]),
    correct: z.string().optional(),
  })
  .transform((data, ctx) => {
    const filled = data.options
      .map((content, index) => ({ content, index: index + 1 }))
      .filter((entry) => entry.content !== "");
    if (filled.length < 2) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "Câu hỏi cần tối thiểu 2 phương án." });
      return z.NEVER;
    }
    const correct = Number(data.correct);
    if (!filled.some((entry) => entry.index === correct)) {
      ctx.addIssue({ code: "custom", path: ["correct"], message: "Hãy chọn đúng 1 phương án đúng." });
      return z.NEVER;
    }
    return {
      content: data.content,
      point: data.point,
      options: filled.map((entry) => ({ content: entry.content, isCorrect: entry.index === correct })),
    };
  });

export type QuizQuestionInput = z.input<typeof quizQuestionSchema>;

export const quizIdSchema = id("Mã quiz không hợp lệ.");
export const resultIdSchema = id("Mã bài làm không hợp lệ.");
export const classIdSchema = id("Mã lớp không hợp lệ.");

/** US-43: giảng viên chấm bài nộp file, thang 10. */
export const gradeFileSchema = z.object({
  score: z
    .string()
    .trim()
    .transform((value, ctx) => {
      const number = Number(value.replace(",", "."));
      if (value === "" || !Number.isFinite(number) || number < 0 || number > 10) {
        ctx.addIssue({ code: "custom", message: "Điểm từ 0 tới 10." });
        return z.NEVER;
      }
      return Math.round(number * 100) / 100;
    }),
  comment: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .transform((value) => (value ? value : null)),
});

export type GradeFileInput = z.input<typeof gradeFileSchema>;

export const feedbackIdSchema = id("Mã báo sai sót không hợp lệ.");

/** US-50: giảng viên mô tả sai sót (câu hỏi hoặc đáp án) của quiz. */
export const feedbackSchema = z.object({
  content: z.string().trim().min(10, { error: "Hãy mô tả sai sót (tối thiểu 10 ký tự)." }).max(3000),
});

/** US-50: Admin xử lý — chấp nhận (điều chỉnh điểm từng bài, có ghi chú) hoặc từ chối. */
export const resolveFeedbackSchema = z.object({
  decision: z.enum(["RESOLVED", "REJECTED"], { error: "Hãy chọn xử lý hoặc từ chối." }),
  adminNote: z.string().trim().min(5, { error: "Hãy ghi cách xử lý (tối thiểu 5 ký tự)." }).max(2000),
  adjustments: z
    .array(
      z.object({
        resultId: z.coerce.number().int().positive(),
        score: z
          .string()
          .trim()
          .transform((value, ctx) => {
            if (value === "") return null;
            const number = Number(value.replace(",", "."));
            if (!Number.isFinite(number) || number < 0) {
              ctx.addIssue({ code: "custom", message: "Điểm điều chỉnh là số không âm." });
              return z.NEVER;
            }
            return Math.round(number * 100) / 100;
          }),
      }),
    )
    .default([]),
});

export type ResolveFeedbackInput = z.input<typeof resolveFeedbackSchema>;
