import { z } from "zod";

import { QUESTION_STATUSES, QUESTION_TYPES } from "@/server/shared/enums";

const id = (message: string) => z.coerce.number({ error: message }).int().positive({ error: message });

/**
 * US-26, US-27: câu hỏi của môn. Câu trắc nghiệm có tối thiểu 2 phương án và đúng 1 phương án đúng (`correct` là số
 * thứ tự 1, 2, … trong các phương án đã nhập); câu tự luận không có phương án.
 */
export const questionSchema = z
  .object({
    courseId: id("Hãy chọn môn học."),
    type: z.enum(QUESTION_TYPES, { error: "Hãy chọn loại câu hỏi." }),
    description: z
      .string()
      .trim()
      .min(5, { error: "Nội dung câu hỏi tối thiểu 5 ký tự." })
      .max(5000, { error: "Nội dung câu hỏi tối đa 5000 ký tự." }),
    options: z.array(z.string().trim().max(1000, { error: "Mỗi phương án tối đa 1000 ký tự." })).default([]),
    correct: z.string().optional(),
  })
  .transform((data, ctx) => {
    if (data.type === "ESSAY") {
      return { courseId: data.courseId, type: data.type, description: data.description, options: [] };
    }
    // Giữ vị trí ô để số thứ tự đáp án đúng khớp với ô người dùng chọn, rồi bỏ các ô trống.
    const entries = data.options.map((content, index) => ({ content, index: index + 1 }));
    const filled = entries.filter((entry) => entry.content !== "");
    if (filled.length < 2) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "Câu trắc nghiệm cần tối thiểu 2 phương án.",
      });
      return z.NEVER;
    }
    const correct = Number(data.correct);
    if (!filled.some((entry) => entry.index === correct)) {
      ctx.addIssue({
        code: "custom",
        path: ["correct"],
        message: "Hãy chọn đúng 1 phương án đúng (ô đã nhập nội dung).",
      });
      return z.NEVER;
    }
    return {
      courseId: data.courseId,
      type: data.type,
      description: data.description,
      options: filled.map((entry) => ({ content: entry.content, isCorrect: entry.index === correct })),
    };
  });

/** Dữ liệu thô từ form: `type` là chuỗi, Zod kiểm tra. */
export type QuestionInput = Omit<z.input<typeof questionSchema>, "type"> & { type: string };

export const questionIdSchema = id("Mã câu hỏi không hợp lệ.");

export const questionStatusSchema = z.enum(QUESTION_STATUSES, { error: "Trạng thái không hợp lệ." });
