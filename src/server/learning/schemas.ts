import { z } from "zod";

/** US-24: đánh dấu hoàn thành một bài học của lớp. */
export const completeLessonSchema = z.object({
  classId: z.coerce.number({ error: "Mã lớp không hợp lệ." }).int().positive(),
  lessonId: z.coerce.number({ error: "Mã bài học không hợp lệ." }).int().positive(),
});

export type CompleteLessonInput = z.input<typeof completeLessonSchema>;
